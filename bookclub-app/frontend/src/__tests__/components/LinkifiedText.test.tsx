import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import LinkifiedText from '../../components/LinkifiedText';

describe('LinkifiedText', () => {
  it('turns http(s) URLs into links that open in a new tab, leaving trailing punctuation outside', () => {
    render(
      <p>
        <LinkifiedText text="Details: https://nhanya.org.au/walk-and-connect-wyndham/. Also see http://example.com" />
      </p>
    );
    const first = screen.getByRole('link', { name: 'https://nhanya.org.au/walk-and-connect-wyndham/' });
    expect(first).toHaveAttribute('href', 'https://nhanya.org.au/walk-and-connect-wyndham/');
    expect(first).toHaveAttribute('target', '_blank');
    expect(first).toHaveAttribute('rel', 'noopener noreferrer nofollow');
    expect(screen.getByRole('link', { name: 'http://example.com' })).toBeInTheDocument();
    expect(screen.getByText(/Details:/)).toHaveTextContent('Details: https://nhanya.org.au/walk-and-connect-wyndham/. Also see http://example.com');
  });

  it('does not link non-http schemes', () => {
    // Built from parts so the linter doesn't flag a literal script URL.
    const scriptUrl = ['java', 'script:alert(1)'].join('');
    render(<p><LinkifiedText text={`${scriptUrl} and plain text`} /></p>);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('stops link clicks from bubbling to a clickable parent', () => {
    const onParentClick = jest.fn();
    render(
      <div onClick={onParentClick}>
        <LinkifiedText text="Go to https://example.com now" />
      </div>
    );
    fireEvent.click(screen.getByRole('link'));
    expect(onParentClick).not.toHaveBeenCalled();
  });
});
