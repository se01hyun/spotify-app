import React from 'react'

interface CardProps {
  children: React.ReactNode
  className?: string
  glassmorphism?: boolean
  neon?: boolean
}

export function Card({ children, className = '', glassmorphism = false, neon = false }: CardProps) {
  const baseStyles = 'rounded-lg p-6 transition-all duration-300'

  const glassStyles = glassmorphism
    ? 'bg-spotify-dark-gray/50 backdrop-blur-md border border-spotify-gray/20'
    : 'bg-spotify-dark-gray'

  const neonStyles = neon
    ? 'border-2 border-neon-pink shadow-lg shadow-neon-pink/50 hover:shadow-neon-pink/70'
    : ''

  const combinedClassName = `${baseStyles} ${glassStyles} ${neonStyles} ${className}`

  return (
    <div className={combinedClassName}>
      {children}
    </div>
  )
}

interface CardHeaderProps {
  children: React.ReactNode
  className?: string
}

export function CardHeader({ children, className = '' }: CardHeaderProps) {
  return (
    <div className={`mb-4 ${className}`}>
      {children}
    </div>
  )
}

interface CardTitleProps {
  children: React.ReactNode
  className?: string
}

export function CardTitle({ children, className = '' }: CardTitleProps) {
  return (
    <h2 className={`text-2xl font-bold text-spotify-white ${className}`}>
      {children}
    </h2>
  )
}

interface CardDescriptionProps {
  children: React.ReactNode
  className?: string
}

export function CardDescription({ children, className = '' }: CardDescriptionProps) {
  return (
    <p className={`text-spotify-gray mt-2 ${className}`}>
      {children}
    </p>
  )
}

interface CardContentProps {
  children: React.ReactNode
  className?: string
}

export function CardContent({ children, className = '' }: CardContentProps) {
  return (
    <div className={className}>
      {children}
    </div>
  )
}

interface CardFooterProps {
  children: React.ReactNode
  className?: string
}

export function CardFooter({ children, className = '' }: CardFooterProps) {
  return (
    <div className={`mt-6 ${className}`}>
      {children}
    </div>
  )
}
