-- FIFO deduction: only sell from non-expired batches (expiry_date >= current_date or null).
-- Prevents moving stock from batches past expiry.

create or replace function public.apply_invoice_item_stock_deduction(p_invoice_item_id uuid)
returns void
language plpgsql
as $$
declare
  v_item record;
  v_invoice record;
  v_need numeric(18, 4);
  v_batch record;
  v_take numeric(18, 4);
begin
  select * into v_item
  from public.invoice_items
  where id = p_invoice_item_id
  for update;

  if not found then
    raise exception 'invoice item % not found', p_invoice_item_id;
  end if;

  if v_item.stock_deducted then
    return;
  end if;

  select * into v_invoice
  from public.invoices
  where id = v_item.invoice_id;

  if not found then
    raise exception 'invoice % not found', v_item.invoice_id;
  end if;

  if v_invoice.status is distinct from 'posted' then
    return;
  end if;

  v_need := v_item.quantity;

  for v_batch in
    select *
    from public.inventory_batches
    where
      product_id = v_item.product_id
      and business_id = v_invoice.business_id
      and quantity > 0
      and (expiry_date is null or expiry_date >= current_date)
    order by expiry_date nulls last, created_at asc, id asc
    for update
  loop
    exit when v_need <= 0;

    v_take := least(v_need, v_batch.quantity);

    update public.inventory_batches
    set
      quantity = quantity - v_take,
      updated_at = now()
    where id = v_batch.id;

    v_need := v_need - v_take;
  end loop;

  if v_need > 0 then
    raise exception
      'Insufficient sellable stock for product % (short by %). Expired batches cannot be sold.',
      v_item.product_id,
      v_need;
  end if;

  update public.invoice_items
  set
    stock_deducted = true,
    stock_deducted_at = now()
  where id = p_invoice_item_id;
end;
$$;
