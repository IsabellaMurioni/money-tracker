import { createClient } from '@/lib/supabase/client'
import type {
  RecurringIncome,
  MonthlyIncomeInstance,
  Expense,
  Saving,
  Debt,
  DebtInstallment
} from '@/types'

// ============================================================================
// Thin per-table Supabase CRUD. Every function maps between the app's
// camelCase TS shapes (unchanged from the localStorage era) and the
// database's snake_case columns.
//
// IMPORTANT: Postgres `numeric` columns come back from supabase-js as
// STRINGS (to avoid float precision loss) - every row->app mapper below
// explicitly Number()s money fields. Forgetting this is a real, easy bug:
// values would silently become strings that happen to *look* right until
// something adds or compares them.
//
// `id` is the app's own client-generated id (text, not a DB-generated
// uuid) - see supabase/migrations/0001_init.sql for why. Every insert
// supplies it explicitly; nothing here ever needs to reconcile a "local id"
// with a "server id" because there is only ever one id.
//
// user_id is NEVER passed explicitly - the column defaults to auth.uid()
// server-side and RLS enforces it can't be anything else regardless.
// ============================================================================

function num(v: unknown): number {
  return v === null || v === undefined ? 0 : Number(v)
}
function numOrUndefined(v: unknown): number | undefined {
  return v === null || v === undefined ? undefined : Number(v)
}

// ---------------------------------------------------------------------------
// recurring_incomes
// ---------------------------------------------------------------------------

function rowToRecurringIncome(row: any): RecurringIncome {
  return {
    id: row.id,
    name: row.name,
    amount: num(row.amount),
    frequency: row.frequency,
    selectedMonths: row.selected_months ?? undefined,
    startDate: row.start_date,
    endDate: row.end_date ?? undefined,
    paymentWindow: row.payment_window,
    expectedDay: row.expected_day ?? undefined,
    active: row.active,
    notes: row.notes ?? undefined,
    createdAt: row.created_at
  }
}

export const recurringIncomesDb = {
  async list(): Promise<RecurringIncome[]> {
    const { data, error } = await createClient().from('recurring_incomes').select('*').order('created_at')
    if (error) throw error
    return (data || []).map(rowToRecurringIncome)
  },
  async insert(income: RecurringIncome): Promise<void> {
    const { error } = await createClient().from('recurring_incomes').insert({
      id: income.id,
      name: income.name,
      amount: income.amount,
      frequency: income.frequency,
      selected_months: income.selectedMonths ?? null,
      start_date: income.startDate,
      end_date: income.endDate ?? null,
      payment_window: income.paymentWindow,
      expected_day: income.expectedDay ?? null,
      active: income.active,
      notes: income.notes ?? null,
      created_at: income.createdAt
    })
    if (error) throw error
  },
  async update(id: string, updates: Partial<RecurringIncome>): Promise<void> {
    const patch: Record<string, unknown> = {}
    if (updates.name !== undefined) patch.name = updates.name
    if (updates.amount !== undefined) patch.amount = updates.amount
    if (updates.frequency !== undefined) patch.frequency = updates.frequency
    if (updates.selectedMonths !== undefined) patch.selected_months = updates.selectedMonths ?? null
    if (updates.startDate !== undefined) patch.start_date = updates.startDate
    if (updates.endDate !== undefined) patch.end_date = updates.endDate ?? null
    if (updates.paymentWindow !== undefined) patch.payment_window = updates.paymentWindow
    if (updates.expectedDay !== undefined) patch.expected_day = updates.expectedDay ?? null
    if (updates.active !== undefined) patch.active = updates.active
    if (updates.notes !== undefined) patch.notes = updates.notes ?? null
    const { error } = await createClient().from('recurring_incomes').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id: string): Promise<void> {
    const { error } = await createClient().from('recurring_incomes').delete().eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// income_instances
// ---------------------------------------------------------------------------

function rowToIncomeInstance(row: any): MonthlyIncomeInstance {
  return {
    id: row.id,
    recurringIncomeId: row.recurring_income_id ?? undefined,
    month: row.month,
    name: row.name,
    expectedAmount: num(row.expected_amount),
    expectedDate: row.expected_date,
    paymentWindowLabel: row.payment_window_label,
    category: row.category ?? undefined,
    status: row.status,
    receivedDate: row.received_date ?? undefined,
    receivedAmount: numOrUndefined(row.received_amount),
    paymentMethod: row.payment_method ?? undefined,
    notes: row.notes ?? undefined,
    isExtra: row.is_extra ?? undefined
  }
}

function incomeInstanceToRow(instance: MonthlyIncomeInstance) {
  return {
    id: instance.id,
    recurring_income_id: instance.recurringIncomeId ?? null,
    month: instance.month,
    name: instance.name,
    expected_amount: instance.expectedAmount,
    expected_date: instance.expectedDate,
    payment_window_label: instance.paymentWindowLabel,
    category: instance.category ?? null,
    status: instance.status,
    received_date: instance.receivedDate ?? null,
    received_amount: instance.receivedAmount ?? null,
    payment_method: instance.paymentMethod ?? null,
    notes: instance.notes ?? null,
    is_extra: instance.isExtra ?? false
  }
}

export const incomeInstancesDb = {
  async list(): Promise<MonthlyIncomeInstance[]> {
    const { data, error } = await createClient().from('income_instances').select('*').order('expected_date')
    if (error) throw error
    return (data || []).map(rowToIncomeInstance)
  },
  async insert(instance: MonthlyIncomeInstance): Promise<void> {
    const { error } = await createClient().from('income_instances').insert(incomeInstanceToRow(instance))
    if (error) throw error
  },
  // Instances are frequently generated in a batch (ensureInstancesAround) -
  // one round trip instead of N.
  async insertMany(instances: MonthlyIncomeInstance[]): Promise<void> {
    if (instances.length === 0) return
    const { error } = await createClient().from('income_instances').insert(instances.map(incomeInstanceToRow))
    if (error) throw error
  },
  async update(id: string, updates: Partial<MonthlyIncomeInstance>): Promise<void> {
    const patch: Record<string, unknown> = {}
    if (updates.name !== undefined) patch.name = updates.name
    if (updates.expectedAmount !== undefined) patch.expected_amount = updates.expectedAmount
    if (updates.expectedDate !== undefined) patch.expected_date = updates.expectedDate
    if (updates.category !== undefined) patch.category = updates.category ?? null
    if (updates.status !== undefined) patch.status = updates.status
    if (updates.receivedDate !== undefined) patch.received_date = updates.receivedDate ?? null
    if (updates.receivedAmount !== undefined) patch.received_amount = updates.receivedAmount ?? null
    if (updates.paymentMethod !== undefined) patch.payment_method = updates.paymentMethod ?? null
    if (updates.notes !== undefined) patch.notes = updates.notes ?? null
    const { error } = await createClient().from('income_instances').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id: string): Promise<void> {
    const { error } = await createClient().from('income_instances').delete().eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// expenses
// ---------------------------------------------------------------------------

function rowToExpense(row: any): Expense {
  return {
    id: row.id,
    category: row.category,
    paymentMethod: row.payment_method,
    amount: num(row.amount),
    date: row.date,
    month: row.month,
    description: row.description ?? undefined
  }
}

export const expensesDb = {
  async list(): Promise<Expense[]> {
    const { data, error } = await createClient().from('expenses').select('*').order('date')
    if (error) throw error
    return (data || []).map(rowToExpense)
  },
  async insert(expense: Expense): Promise<void> {
    const { error } = await createClient().from('expenses').insert({
      id: expense.id,
      category: expense.category,
      payment_method: expense.paymentMethod,
      amount: expense.amount,
      date: expense.date,
      month: expense.month,
      description: expense.description ?? null
    })
    if (error) throw error
  },
  async update(id: string, updates: Partial<Expense>): Promise<void> {
    const patch: Record<string, unknown> = {}
    if (updates.category !== undefined) patch.category = updates.category
    if (updates.paymentMethod !== undefined) patch.payment_method = updates.paymentMethod
    if (updates.amount !== undefined) patch.amount = updates.amount
    if (updates.date !== undefined) patch.date = updates.date
    if (updates.month !== undefined) patch.month = updates.month
    if (updates.description !== undefined) patch.description = updates.description ?? null
    const { error } = await createClient().from('expenses').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id: string): Promise<void> {
    const { error } = await createClient().from('expenses').delete().eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// savings
// ---------------------------------------------------------------------------

function rowToSaving(row: any): Saving {
  return {
    id: row.id,
    amount: num(row.amount),
    date: row.date,
    month: row.month,
    description: row.description ?? undefined
  }
}

export const savingsDb = {
  async list(): Promise<Saving[]> {
    const { data, error } = await createClient().from('savings').select('*').order('date')
    if (error) throw error
    return (data || []).map(rowToSaving)
  },
  async insert(saving: Saving): Promise<void> {
    const { error } = await createClient().from('savings').insert({
      id: saving.id,
      amount: saving.amount,
      date: saving.date,
      month: saving.month,
      description: saving.description ?? null
    })
    if (error) throw error
  },
  async update(id: string, updates: Partial<Saving>): Promise<void> {
    const patch: Record<string, unknown> = {}
    if (updates.amount !== undefined) patch.amount = updates.amount
    if (updates.date !== undefined) patch.date = updates.date
    if (updates.month !== undefined) patch.month = updates.month
    if (updates.description !== undefined) patch.description = updates.description ?? null
    const { error } = await createClient().from('savings').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id: string): Promise<void> {
    const { error } = await createClient().from('savings').delete().eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// debts
// ---------------------------------------------------------------------------

function rowToDebt(row: any): Debt {
  return {
    id: row.id,
    name: row.name,
    totalAmount: num(row.total_amount),
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt: row.created_at
  }
}

export const debtsDb = {
  async list(): Promise<Debt[]> {
    const { data, error } = await createClient().from('debts').select('*').order('created_at')
    if (error) throw error
    return (data || []).map(rowToDebt)
  },
  async insert(debt: Debt): Promise<void> {
    const { error } = await createClient().from('debts').insert({
      id: debt.id,
      name: debt.name,
      total_amount: debt.totalAmount,
      notes: debt.notes ?? null,
      status: debt.status,
      created_at: debt.createdAt
    })
    if (error) throw error
  },
  async update(id: string, updates: Partial<Debt>): Promise<void> {
    const patch: Record<string, unknown> = {}
    if (updates.name !== undefined) patch.name = updates.name
    if (updates.totalAmount !== undefined) patch.total_amount = updates.totalAmount
    if (updates.notes !== undefined) patch.notes = updates.notes ?? null
    if (updates.status !== undefined) patch.status = updates.status
    const { error } = await createClient().from('debts').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id: string): Promise<void> {
    // debt_installments has ON DELETE CASCADE - this removes its installments too.
    const { error } = await createClient().from('debts').delete().eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// debt_installments
// ---------------------------------------------------------------------------

function rowToInstallment(row: any): DebtInstallment {
  return {
    id: row.id,
    debtId: row.debt_id,
    installmentNumber: row.installment_number,
    month: row.month,
    dueDate: row.due_date,
    amount: num(row.amount),
    status: row.status,
    paidAmount: numOrUndefined(row.paid_amount),
    paidDate: row.paid_date ?? undefined,
    paymentMethod: row.payment_method ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function installmentToRow(installment: DebtInstallment) {
  return {
    id: installment.id,
    debt_id: installment.debtId,
    installment_number: installment.installmentNumber,
    month: installment.month,
    due_date: installment.dueDate,
    amount: installment.amount,
    status: installment.status,
    paid_amount: installment.paidAmount ?? null,
    paid_date: installment.paidDate ?? null,
    payment_method: installment.paymentMethod ?? null,
    notes: installment.notes ?? null,
    created_at: installment.createdAt,
    updated_at: installment.updatedAt
  }
}

export const installmentsDb = {
  async list(): Promise<DebtInstallment[]> {
    const { data, error } = await createClient().from('debt_installments').select('*').order('due_date')
    if (error) throw error
    return (data || []).map(rowToInstallment)
  },
  async insert(installment: DebtInstallment): Promise<void> {
    const { error } = await createClient().from('debt_installments').insert(installmentToRow(installment))
    if (error) throw error
  },
  // addInstallment/addDebt can renumber several sibling installments at
  // once (installmentNumber reassignment) - one round trip for the batch.
  async upsertMany(installments: DebtInstallment[]): Promise<void> {
    if (installments.length === 0) return
    const { error } = await createClient().from('debt_installments').upsert(installments.map(installmentToRow))
    if (error) throw error
  },
  async update(id: string, updates: Partial<DebtInstallment>): Promise<void> {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (updates.month !== undefined) patch.month = updates.month
    if (updates.dueDate !== undefined) patch.due_date = updates.dueDate
    if (updates.amount !== undefined) patch.amount = updates.amount
    if (updates.status !== undefined) patch.status = updates.status
    if (updates.paidAmount !== undefined) patch.paid_amount = updates.paidAmount ?? null
    if (updates.paidDate !== undefined) patch.paid_date = updates.paidDate ?? null
    if (updates.paymentMethod !== undefined) patch.payment_method = updates.paymentMethod ?? null
    if (updates.notes !== undefined) patch.notes = updates.notes ?? null
    const { error } = await createClient().from('debt_installments').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id: string): Promise<void> {
    const { error } = await createClient().from('debt_installments').delete().eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// profiles (display name)
// ---------------------------------------------------------------------------
//
// Note: the `import_user_data` RPC and the `profiles.migrated_at` column it
// sets still exist in the database (see supabase/migrations/0001_init.sql) -
// intentionally left in place server-side since removing a DB function/column
// is a schema change, out of scope for an app-layer cleanup. Nothing in the
// app calls the RPC or reads migrated_at anymore; the one-time local ->
// Supabase migration this supported is complete.

export const profilesDb = {
  async get(userId: string): Promise<{ name: string | null } | null> {
    const { data, error } = await createClient().from('profiles').select('*').eq('id', userId).maybeSingle()
    if (error) throw error
    if (!data) return null
    return { name: data.name }
  }
}
