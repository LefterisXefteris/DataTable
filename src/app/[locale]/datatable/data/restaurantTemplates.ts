import type { Sheet } from '../types';

export const RESTAURANT_TEMPLATES: Partial<Sheet>[] = [
  {
    name: 'Master Inventory',
    sheetType: 'inventory',
    columns: [
      { id: 'itemName', name: 'Item Name', type: 'text', width: 200, required: true },
      { id: 'category', name: 'Category', type: 'dropdown', options: ['Produce', 'Dairy', 'Meat', 'Dry Goods', 'Beverage'], width: 150 },
      { id: 'unit', name: 'Unit', type: 'text', width: 80, defaultValue: 'kg' },
      { id: 'costPerUnit', name: 'Cost / Unit ($)', type: 'number', width: 120 },
      { id: 'parLevel', name: 'Par Level', type: 'number', width: 100 },
      { id: 'currentStock', name: 'Current Stock', type: 'number', width: 120 },
      { id: 'supplier', name: 'Supplier', type: 'text', width: 150 },
    ],
    data: [
      { id: 1, itemName: 'Tomatoes', category: 'Produce', unit: 'kg', costPerUnit: 2.50, parLevel: 20, currentStock: 5, supplier: 'FarmFresh' },
      { id: 2, itemName: 'Flour (00)', category: 'Dry Goods', unit: 'kg', costPerUnit: 1.20, parLevel: 50, currentStock: 45, supplier: 'BakingCo' },
      { id: 3, itemName: 'Olive Oil', category: 'Dry Goods', unit: 'L', costPerUnit: 8.00, parLevel: 10, currentStock: 2, supplier: 'ItalianImports' },
      { id: 4, itemName: 'Mozzarella', category: 'Dairy', unit: 'kg', costPerUnit: 12.00, parLevel: 15, currentStock: 12, supplier: 'CheeseBros' },
    ],
  },
  {
    name: 'Menu Engineering',
    sheetType: 'menu',
    columns: [
      { id: 'dishName', name: 'Dish Name', type: 'text', width: 200 },
      { id: 'sellingPrice', name: 'Selling Price ($)', type: 'number', width: 120 },
      { id: 'foodCost', name: 'Food Cost ($)', type: 'number', width: 120 },
      // Margins will be calculated by AI or Formulas in the future, for now we let users input or AI optimize
      { id: 'margin', name: 'Margin %', type: 'text', width: 100 },
      { id: 'category', name: 'Category', type: 'dropdown', options: ['Starter', 'Main', 'Dessert'], width: 120 },
      { id: 'popularity', name: 'Sales Vol (Wk)', type: 'number', width: 120 },
    ],
    data: [
      { id: 1, dishName: 'Margherita Pizza', sellingPrice: 14.00, foodCost: 3.50, margin: '75%', category: 'Main', popularity: 150 },
      { id: 2, dishName: 'Truffle Pasta', sellingPrice: 22.00, foodCost: 8.00, margin: '64%', category: 'Main', popularity: 80 },
      { id: 3, dishName: 'Caesar Salad', sellingPrice: 12.00, foodCost: 2.50, margin: '79%', category: 'Starter', popularity: 45 },
    ],
  },
  {
    name: 'Staff Rota',
    sheetType: 'staff_rota',
    columns: [
      { id: 'staffName', name: 'Staff Name', type: 'text', width: 180 },
      { id: 'role', name: 'Role', type: 'dropdown', options: ['Chef', 'Sous Chef', 'Waiter', 'Bartender', 'Manager'], width: 120 },
      { id: 'monday', name: 'Monday', type: 'text', width: 150, defaultValue: 'OFF' },
      { id: 'tuesday', name: 'Tuesday', type: 'text', width: 150, defaultValue: 'OFF' },
      { id: 'wednesday', name: 'Wednesday', type: 'text', width: 150, defaultValue: 'OFF' },
      { id: 'thursday', name: 'Thursday', type: 'text', width: 150, defaultValue: 'OFF' },
      { id: 'friday', name: 'Friday', type: 'text', width: 150, defaultValue: 'OFF' },
      { id: 'saturday', name: 'Saturday', type: 'text', width: 150, defaultValue: 'OFF' },
      { id: 'sunday', name: 'Sunday', type: 'text', width: 150, defaultValue: 'OFF' },
    ],
    data: [
      { id: 1, staffName: 'John Doe', role: 'Chef', monday: '10am - 10pm', tuesday: '10am - 10pm', wednesday: 'OFF', thursday: 'OFF', friday: '4pm - 11pm', saturday: '4pm - 11pm', sunday: '12pm - 9pm' },
      { id: 2, staffName: 'Jane Smith', role: 'Manager', monday: 'OFF', tuesday: '9am - 5pm', wednesday: '9am - 5pm', thursday: '9am - 5pm', friday: '9am - 5pm', saturday: 'OFF', sunday: 'OFF' },
    ],
  },
];
