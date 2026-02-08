import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  children: React.ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center font-bold rounded-full transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-spotify-green focus:ring-offset-2 focus:ring-offset-spotify-black disabled:opacity-50 disabled:cursor-not-allowed'

  const variantStyles = {
    primary: 'bg-spotify-green text-white hover:bg-spotify-green-dark active:scale-95',
    secondary: 'bg-spotify-white text-spotify-black hover:bg-spotify-gray active:scale-95',
    outline: 'bg-transparent text-spotify-white border-2 border-spotify-white hover:bg-spotify-white hover:text-spotify-black active:scale-95',
    ghost: 'bg-transparent text-spotify-white hover:bg-spotify-dark-gray active:scale-95',
  }

  const sizeStyles = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  }

  const combinedClassName = `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`

  return (
    <button
      className={combinedClassName}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
