export const EXPENSE_CATEGORIES = [
  { value: 'rent', label: 'Rent' },
  { value: 'groceries', label: 'Groceries' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'water', label: 'Water' },
  { value: 'internet', label: 'Internet' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'transport', label: 'Transport' },
  { value: 'other', label: 'Other' },
];

export const CATEGORY_COLORS = {
  rent: '#6366f1',
  groceries: '#10b981',
  electricity: '#f59e0b',
  water: '#38bdf8',
  internet: '#8b5cf6',
  maintenance: '#ec4899',
  transport: '#14b8a6',
  other: '#94a3b8',
};

export const SPLIT_TYPES = [
  { value: 'equal', label: 'Equal Split', description: 'Divide the total evenly among selected roommates' },
  { value: 'custom', label: 'Custom Amount', description: 'Specify exact currency amount per roommate' },
  { value: 'percentage', label: 'Percentage', description: 'Split by percentages totaling 100%' },
];

export const TASK_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const TASK_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'other', label: 'Other' },
];

export const SETTLEMENT_STATUSES = ['Pending', 'Confirmed', 'Rejected'];

export const CHART_COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#38bdf8',
  '#ec4899',
  '#a78bfa',
  '#fb7185',
  '#14b8a6',
];
