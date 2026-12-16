import React from 'react';
import { ElementType, forwardRef, ReactElement } from 'react';
import { domElements } from './constants';
import * as W from './types';
import { evaluateClassName } from './utils';

export const styled: W.Styled = function (
  component,
  {
    className: defaultClassName,
    variants,
    transient,
    defaultProps,
    compoundVariants,
    defaultVariants,
  }
) {
  // Variant props must not reach the DOM (tag) or, when transient, the
  // wrapped component. Delete the keys instead of overriding them with
  // `undefined`: React warns about unknown camelCase props even when undefined.
  const variantKeys = variants ? Object.keys(variants) : [];
  const transientKeys = transient
    ? variantKeys.filter(key => transient.includes(key))
    : [];
  const Component = <As extends ElementType>(
    { as: asProp, ...props }: W.StyledProps<As, any, any>,
    ref: any
  ): ReactElement<any, any> => {
    const Tag = (asProp || component) as ElementType;
    const isTag = typeof component === 'string';
    const forwardedProps: Record<string, any> = { ...defaultProps, ...props };
    const keysToRemove = isTag ? variantKeys : transientKeys;
    for (let i = 0; i < keysToRemove.length; i++) {
      delete forwardedProps[keysToRemove[i]];
    }

    return (
      <Tag
        {...forwardedProps}
        ref={isTag ? ref : undefined}
        className={
          evaluateClassName(
            props,
            variants || {},
            defaultVariants,
            compoundVariants,
            defaultClassName
          ) || undefined
        }
      />
    );
  };

  if (typeof component === 'string') {
    return forwardRef(Component) as any;
  }

  return Component;
} as W.Styled;

// Add all styled.[tag] functions (such as styled.a, styled.div, ...)
domElements.forEach(domElement => {
  styled[domElement] = ((className, config) =>
    styled(domElement, { ...config, className })) as W.StyledTagFunction<
    typeof domElement
  >;
});
