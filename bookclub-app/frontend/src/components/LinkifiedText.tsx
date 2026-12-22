import React from 'react';

// Only http(s) links are turned into anchors, so text like "javascript:" is never clickable.
const URL_RE = /(https?:\/\/[^\s<>"']+)/g;
// Punctuation that usually ends a sentence rather than belonging to the URL.
const TRAILING_PUNCT_RE = /[.,;:!?)\]]+$/;

interface LinkifiedTextProps {
  text: string;
  linkClassName?: string;
}

/**
 * Renders plain text with any http(s) URLs as clickable links that open in a new tab.
 * Link clicks don't bubble, so it's safe inside clickable cards.
 */
const LinkifiedText: React.FC<LinkifiedTextProps> = ({
  text,
  linkClassName = 'text-indigo-600 underline break-all hover:text-indigo-800',
}) => {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <React.Fragment key={i}>{part}</React.Fragment>;
        const trailing = part.match(TRAILING_PUNCT_RE)?.[0] || '';
        const url = trailing ? part.slice(0, -trailing.length) : part;
        return (
          <React.Fragment key={i}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={linkClassName}
              onClick={(e) => e.stopPropagation()}
            >
              {url}
            </a>
            {trailing}
          </React.Fragment>
        );
      })}
    </>
  );
};

export default LinkifiedText;
