import React from 'react';
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer';

function collectText(node: ReactTestInstance | string | number): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  return node.children.map(child => collectText(child)).join('');
}

export function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(element);
  });

  return {
    unmount: () => {
      act(() => {
        tree.unmount();
      });
    },
    rerender: (next: React.ReactElement) => {
      act(() => {
        tree.update(next);
      });
    },
    getByText: (matcher: string | RegExp): ReactTestInstance => {
      const matches = tree.root.findAll(instance => {
        const hasChildInstance = instance.children.some(
          child => typeof child !== 'string' && typeof child !== 'number',
        );
        if (hasChildInstance) {
          return false;
        }
        const text = collectText(instance);
        if (typeof matcher === 'string') {
          return text === matcher;
        }
        return matcher.test(text);
      });

      if (matches.length === 0) {
        throw new Error(`Unable to find an element with text: ${String(matcher)}`);
      }
      return matches[0];
    },
  };
}

export function renderHook<TResult, TProps = undefined>(
  callback: (props: TProps) => TResult,
  options?: { initialProps?: TProps },
) {
  const result = { current: undefined as unknown as TResult };

  function HookHarness({ hookProps }: { hookProps: TProps }) {
    result.current = callback(hookProps);
    return null;
  }

  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<HookHarness hookProps={options?.initialProps as TProps} />);
  });

  return {
    result,
    rerender: (nextProps?: TProps) => {
      act(() => {
        tree.update(<HookHarness hookProps={nextProps as TProps} />);
      });
    },
    unmount: () => {
      act(() => {
        tree.unmount();
      });
    },
  };
}

export { act };
