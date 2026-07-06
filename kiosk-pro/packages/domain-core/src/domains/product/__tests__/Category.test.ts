import { describe, it, expect } from 'vitest';
import { Category } from '../entities/Category';
import { LocalizedString } from '../../../shared/value-objects';

describe('Category Domain', () => {
  describe('Category.create', () => {
    it('should create a valid category', () => {
      const category = Category.create({
        name: LocalizedString.single('Burgers'),
        description: LocalizedString.single('Delicious burgers'),
        sortOrder: 1,
      });

      expect(category.id.value).toMatch(/^cat_/);
      expect(category.name.value).toBe('Burgers');
      expect(category.sortOrder).toBe(1);
      expect(category.isActive).toBe(true);
    });

    it('should default sort order to 0', () => {
      const category = Category.create({
        name: LocalizedString.single('Drinks'),
        description: LocalizedString.single('Refreshing drinks'),
      });

      expect(category.sortOrder).toBe(0);
    });
  });

  describe('serialization', () => {
    it('should round-trip through snapshot', () => {
      const original = Category.create({
        name: LocalizedString.create({ en: 'Sides', es: 'Acompañamientos' }),
        description: LocalizedString.single('Side dishes'),
        sortOrder: 3,
      });

      const snapshot = original.toSnapshot();
      expect(snapshot.name).toEqual({ en: 'Sides', es: 'Acompañamientos' });
      expect(snapshot.sortOrder).toBe(3);
    });
  });
});
