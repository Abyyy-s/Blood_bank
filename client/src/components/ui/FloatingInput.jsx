import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import clsx from 'clsx';

export default function FloatingInput({
  label,
  type = 'text',
  value,
  onChange,
  error,
  icon: IconOrElement,
  id,
  name,
  required,
  className,
  ...rest
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;
  const hasValue = value !== undefined && value !== null && value.toString().length > 0;
  const active = isFocused || hasValue;

  const renderIcon = () => {
    if (!IconOrElement) return null;
    if (React.isValidElement(IconOrElement)) {
      return IconOrElement;
    }
    const IconComponent = IconOrElement;
    return <IconComponent className="w-4 h-4" />;
  };

  return (
    <div className={clsx('relative w-full', className)}>
      <div
        className={clsx(
          'relative flex items-center bg-surface-elevated/80 rounded-xl border transition-all duration-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
          error
            ? 'border-rose-500/70 shadow-[0_0_12px_rgba(244,63,94,0.15)]'
            : isFocused
            ? 'border-rose-500/60 shadow-[0_0_16px_rgba(225,29,72,0.18)]'
            : 'border-white/[0.08] hover:border-white/[0.14]'
        )}
      >
        {IconOrElement && (
          <div className="pl-3.5 pr-2 text-zinc-500 flex items-center justify-center shrink-0">
            {renderIcon()}
          </div>
        )}

        <div className="relative flex-1 flex flex-col justify-center min-h-[50px]">
          <motion.label
            htmlFor={id}
            initial={false}
            animate={{
              y: active ? -13 : 0,
              scale: active ? 0.78 : 1,
              color: error ? '#f43f5e' : isFocused ? '#fb7185' : '#71717a',
            }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className={clsx(
              'absolute left-0 pointer-events-none origin-left text-xs sm:text-sm font-medium tracking-tight',
              !IconOrElement && 'pl-4'
            )}
          >
            {label} {required && <span className="text-rose-500">*</span>}
          </motion.label>

          <input
            id={id}
            name={name}
            type={inputType}
            value={value}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            required={required}
            className={clsx(
              'w-full bg-transparent border-none outline-none text-zinc-100 text-sm pt-4 pb-1 font-medium',
              !IconOrElement && 'pl-4',
              isPassword && 'pr-10'
            )}
            {...rest}
          />
        </div>

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 p-1 rounded-lg text-zinc-500 hover:text-zinc-200 transition-colors focus-visible:outline-none"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.15 }}
            className="text-rose-400 text-xs font-medium mt-1.5 pl-1 flex items-center gap-1"
          >
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
