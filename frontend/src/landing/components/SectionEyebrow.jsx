export default function SectionEyebrow({ children, className = '', ...props }) {
  return (
    <span
      className={`font-login-label text-login-label-sm uppercase ${className}`}
      {...props}
    >
      {children}
    </span>
  )
}
