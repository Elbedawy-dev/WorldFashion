import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display-lg',
            'display-md',
            'display-hero',
            'display-hero-mobile',
            'headline-xl',
            'headline-lg',
            'headline-md',
            'headline-sm',
            'title-lg',
            'title-md',
            'body-lg',
            'body-md',
            'body-sm',
            'label-lg',
            'label-md',
            'label-sm',
            'price-lg',
            'price-sm',
            'currency-stat',
          ],
        },
      ],
    },
  },
});

export function cn(...inputs) {
  return customTwMerge(clsx(inputs));
}
