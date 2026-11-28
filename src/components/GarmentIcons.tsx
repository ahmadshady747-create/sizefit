import type { GarmentType } from '../types/sizing';

interface IconProps {
  className?: string;
}

export function BrandTapeMark({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="6" width="22" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M8 6V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 6V10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 6V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 6V10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="20" cy="17" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function GarmentIcon({
  type,
  className = 'w-6 h-6',
}: {
  type: GarmentType;
  className?: string;
}) {
  switch (type) {
    case 'tshirt':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M8.5 4L4 6.5L6 10.5L8 9.5V20H16V9.5L18 10.5L20 6.5L15.5 4C14.7 5.2 13.5 5.8 12 5.8C10.5 5.8 9.3 5.2 8.5 4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shirt':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M8.5 4L4 6.5L5.2 13.5L7.5 13V20H16.5V13L18.8 13.5L20 6.5L15.5 4L12 7.5L8.5 4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 7.5V20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'hoodie':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M8 5.5C8.5 3.8 10 3 12 3C14 3 15.5 3.8 16 5.5L20 7.5L18.5 15L16.5 14.5V20H7.5V14.5L5.5 15L4 7.5L8 5.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M9.5 15.5H14.5L15 18H9L9.5 15.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M10.5 7.5V10.5M13.5 7.5V10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'jacket':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M8.5 4L4 6.5L4.8 16.5H7.5V20H16.5V16.5H19.2L20 6.5L15.5 4L12 6.8L8.5 4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 6.8V20" stroke="currentColor" strokeWidth="1.6" />
          <path d="M9 13.5H10.5M13.5 13.5H15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'pants':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 4H17L18.2 20H13.8L12 11.2L10.2 20H5.8L7 4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7 7.5H17" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'dress':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M9.5 4L8.5 8.5L5.5 20H18.5L15.5 8.5L14.5 4C13.8 5.2 13 5.7 12 5.7C11 5.7 10.2 5.2 9.5 4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M8.3 10.5H15.7" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
  }
}
