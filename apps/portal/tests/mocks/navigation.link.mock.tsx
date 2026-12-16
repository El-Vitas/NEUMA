import type { ComponentProps, ReactElement } from 'react';

type IProps = ComponentProps<'a'> & {
  readonly prefetch?: boolean;
  readonly replace?: boolean;
  readonly scroll?: boolean;
};

export const MockNavigationLink = ({
  prefetch: _prefetch,
  replace: _replace,
  scroll: _scroll,
  ...anchorProps
}: IProps): ReactElement => <a {...anchorProps} />;
