// Minimal bottom-border input with a floating label and optional trailing control.
export default function UnderlineInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  required = false,
  maxLength,
  trailing,
}) {
  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder=" "
        required={required}
        maxLength={maxLength}
        autoComplete={autoComplete}
        className="peer w-full rounded-none border-0 border-b border-[#d8c9b4] bg-transparent px-0 pb-2 pr-11 pt-5 text-[15px] leading-6 text-[#123d30] outline-none transition-[border-color,box-shadow] duration-200 focus:border-[#c99a4b] focus-visible:ring-2 focus-visible:ring-[#b07d2b] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f7f1e8] motion-reduce:transition-none [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#f7f1e8] [&:-webkit-autofill]:[-webkit-text-fill-color:#123d30]"
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-0 top-5 origin-left text-[15px] leading-6 text-[#6f6254] transition-[transform,color] duration-200 ease-out peer-focus:-translate-y-5 peer-focus:scale-75 peer-focus:text-[#8a641f] peer-[:not(:placeholder-shown)]:-translate-y-5 peer-[:not(:placeholder-shown)]:scale-75 motion-reduce:transition-none"
      >
        {label}
      </label>
      {trailing && (
        <div className="absolute right-0 top-1/2 flex -translate-y-1/2 items-center">
          {trailing}
        </div>
      )}
    </div>
  )
}
