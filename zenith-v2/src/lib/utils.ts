import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { parseISO } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function safeDate(date: any): Date | null {
  if (!date) return null;
  
  // Firestore Timestamp
  if (date && typeof date.toDate === 'function') {
    return date.toDate();
  }
  
  // Date object
  if (date instanceof Date) {
    return isNaN(date.getTime()) ? null : date;
  }
  
  // String or number
  const d = new Date(date);
  return isNaN(d.getTime()) ? null : d;
}

export function safeParseISO(dateVal: any): Date {
  if (!dateVal) return new Date();
  
  if (typeof dateVal === 'string') {
    try {
      const parsed = parseISO(dateVal);
      if (!isNaN(parsed.getTime())) return parsed;
    } catch {
      // fallback
    }
  }
  
  const d = safeDate(dateVal);
  return d || new Date();
}

export function formatDate(date: any) {
  const d = safeDate(date);
  if (!d) return 'N/A';
  return d.toLocaleDateString();
}

