import { cva } from 'class-variance-authority';

const buttonVariants = cva(
  "focus-visible:border-primary/50 focus-visible:ring-primary/35 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive inline-flex shrink-0 items-center justify-center gap-2 rounded-none text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary hover:bg-primary/90 text-white',
        destructive:
          'bg-destructive hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60 text-white',
        primary: 'bg-primary hover:bg-primary/90 text-white',
        secondary:
          'border-primary/45 text-primary-soft hover:border-primary/65 hover:bg-primary/10 border bg-transparent',
        ghost: 'text-primary-soft hover:bg-primary/10 bg-transparent',
        outline:
          'border-primary/35 bg-background text-primary-soft hover:bg-primary/10 dark:bg-input/30 dark:hover:bg-input/50 border',
        secondary_legacy: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost_legacy: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        link: 'text-primary-soft underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: "h-6 gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-xs': "size-6 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export { buttonVariants };
