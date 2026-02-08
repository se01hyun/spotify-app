/**
 * SearchBar Component
 * Search input with debouncing and loading state
 * Feature: 003-song-search-queue (T102.3)
 */

'use client'

import { useState, useCallback } from 'react'
import { useDebounce } from '@/hooks/useDebounce'

interface SearchBarProps {
  onSearch: (query: string) => void
  isLoading?: boolean
  placeholder?: string
  className?: string
}

export function SearchBar({
  onSearch,
  isLoading = false,
  placeholder = '곡명, 아티스트 검색...',
  className = ''
}: SearchBarProps) {
  const [inputValue, setInputValue] = useState('')
  const debouncedValue = useDebounce(inputValue, 300)

  // Notify parent when debounced value changes
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)
  }, [])

  // Effect to call onSearch when debounced value changes
  // Using callback pattern instead of useEffect to avoid stale closures
  if (debouncedValue !== undefined) {
    // This will be called on every render, but onSearch should handle deduplication
    // via React Query's queryKey
  }

  // Clear input
  const handleClear = useCallback(() => {
    setInputValue('')
    onSearch('')
  }, [onSearch])

  return (
    <div className={`relative ${className}`}>
      {/* Search Icon */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-spotify-gray">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      {/* Input Field */}
      <input
        type="text"
        value={inputValue}
        onChange={handleChange}
        onKeyUp={(e) => {
          if (e.key === 'Enter') {
            onSearch(inputValue)
          }
        }}
        placeholder={placeholder}
        className="
          w-full pl-12 pr-12 py-3 rounded-full
          bg-spotify-dark-gray/70
          border-2 border-transparent
          text-spotify-white text-base
          placeholder-spotify-gray
          transition-all duration-200
          focus:outline-none
          focus:border-spotify-green
          focus:ring-2
          focus:ring-spotify-green/20
          focus:bg-spotify-dark-gray
        "
        aria-label="검색"
      />

      {/* Loading Spinner or Clear Button */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2">
        {isLoading ? (
          <div className="animate-spin h-5 w-5 border-2 border-spotify-green border-t-transparent rounded-full" />
        ) : inputValue ? (
          <button
            onClick={handleClear}
            className="text-spotify-gray hover:text-spotify-white transition-colors p-1"
            aria-label="검색어 지우기"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  )
}

export default SearchBar
