/**
 * Input Component
 * Feature: 002-session-guest
 */

import React, { forwardRef } from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className = '', ...props }, ref) => {
    const inputStyles = `
      w-full px-4 py-3 rounded-lg 
      bg-spotify-dark-gray/50 
      border-2 border-spotify-gray/30 
      text-spotify-white 
      placeholder-spotify-gray 
      transition-all duration-200
      focus:outline-none 
      focus:border-spotify-green 
      focus:ring-2 
      focus:ring-spotify-green/20
      ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}
      ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''}
      ${className}
    `

    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-spotify-white mb-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={inputStyles.trim()}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-red-500">{error}</p>
        )}
        {!error && helperText && (
          <p className="mt-1 text-sm text-spotify-gray">{helperText}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
