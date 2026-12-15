import React, { useState, useEffect } from 'react';

interface BrandLogoProps {
  src?: string;
  alt?: string;
  className?: string;
}

/**
 * BLACK PANTHER crest with /assets/black-panther-crest.jpg primary visual
 * and a dark-obsidian + royal-purple geometric panther shield fallback.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  src = '/assets/black-panther-crest.jpg',
  alt = 'BLACK PANTHER',
  className = 'w-11 h-11 rounded-xl',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  if (imgFailed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} flex items-center justify-center bg-[#09080E] border border-[#A855F7]/40 overflow-hidden shrink-0`}
      >
        <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M32 6L54 16V33C54 45.5 44.5 54.5 32 58C19.5 54.5 10 45.5 10 33V16L32 6Z"
            fill="#13101E"
            stroke="#A855F7"
            strokeWidth="2.5"
          />
          <path
            d="M21 22L27 27L32 23L37 27L43 22L45 34L32 45L19 34L21 22Z"
            fill="#1F1733"
            stroke="#C084FC"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M24 31L29 33L25 35L24 31Z" fill="#E9D5FF" />
          <path d="M40 31L35 33L39 35L40 31Z" fill="#E9D5FF" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${className} object-cover shrink-0 bg-[#09080E]`}
    />
  );
};
