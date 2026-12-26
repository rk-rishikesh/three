/** The sealed answer. The wax comes off when the case is revealed. */
export function Envelope({ open = false, className = '' }: { open?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 520 300" className={className} aria-hidden="true">
      <rect width="520" height="300" rx="10" fill="#fff5e2" />
      <path d="M0 292 210 130M520 292 310 130" stroke="#d8bd88" strokeWidth="2" fill="none" />
      <path d="M0 10a10 10 0 0 1 10-10h500a10 10 0 0 1 10 10L274 172q-14 8-28 0z" fill="#f1dcb2" stroke="#c9a667" strokeWidth="2" />
      <g style={{ transformOrigin: '260px 165px', transition: 'transform 400ms ease', transform: open ? 'translate(120px, 70px) rotate(28deg)' : undefined }}>
        <path d="M260 121c12-6 18 4 28 6s16 10 14 21 5 18-4 27-20 6-30 12-20-2-30-6-19-11-17-23-3-20 7-27 20-4 32-10z" fill="#c9183a" />
        <circle cx="260" cy="155" r="24" fill="none" stroke="#8d0c26" strokeWidth="3" />
        <path d="M260 139v5m-11 21q-1-20 11-21 12 1 11 21zm8 3h6" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
