#!/usr/bin/env node

/**
 * Environment Variables Checker
 * 
 * This script validates that all required environment variables are set
 * and provides helpful error messages if any are missing.
 */

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ENV_FILE = path.join(__dirname, '..', '.env.local')
const ENV_EXAMPLE = path.join(__dirname, '..', '.env.example')

const REQUIRED_VARS = [
  'NEXTAUTH_URL',
  'NEXTAUTH_SECRET',
  'SPOTIFY_CLIENT_ID',
  'SPOTIFY_CLIENT_SECRET',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
]

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function generateSecret() {
  return crypto.randomBytes(32).toString('base64')
}

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {}
  }

  const content = fs.readFileSync(filePath, 'utf-8')
  const env = {}

  content.split('\n').forEach((line) => {
    line = line.trim()
    if (line && !line.startsWith('#')) {
      const [key, ...valueParts] = line.split('=')
      if (key && valueParts.length > 0) {
        env[key.trim()] = valueParts.join('=').trim()
      }
    }
  })

  return env
}

function checkEnvFile() {
  log('\n🔍 Checking environment variables...\n', 'blue')

  // Check if .env.local exists
  if (!fs.existsSync(ENV_FILE)) {
    log('❌ .env.local file not found!', 'red')
    log('\nCreating .env.local from .env.example...', 'yellow')

    if (fs.existsSync(ENV_EXAMPLE)) {
      let content = fs.readFileSync(ENV_EXAMPLE, 'utf-8')
      
      // Generate a secure NEXTAUTH_SECRET
      const secret = generateSecret()
      content = content.replace('your-nextauth-secret-here', secret)
      
      fs.writeFileSync(ENV_FILE, content)
      log('✅ Created .env.local file', 'green')
      log(`✅ Generated NEXTAUTH_SECRET: ${secret.substring(0, 20)}...`, 'green')
      log('\n⚠️  Please fill in the remaining values in .env.local', 'yellow')
    } else {
      log('❌ .env.example not found. Cannot create .env.local', 'red')
    }
    return false
  }

  // Parse .env.local
  const env = parseEnvFile(ENV_FILE)
  const missing = []
  const warnings = []

  // Check required variables
  REQUIRED_VARS.forEach((varName) => {
    if (!env[varName] || env[varName].includes('your-')) {
      missing.push(varName)
    }
  })

  // Check NEXTAUTH_SECRET length
  if (env.NEXTAUTH_SECRET && env.NEXTAUTH_SECRET.length < 32) {
    warnings.push(
      'NEXTAUTH_SECRET should be at least 32 characters long for security'
    )
  }

  // Check NEXTAUTH_URL format
  if (env.NEXTAUTH_URL && !env.NEXTAUTH_URL.startsWith('http')) {
    warnings.push('NEXTAUTH_URL should start with http:// or https://')
  }

  // Display results
  if (missing.length > 0) {
    log('❌ Missing or incomplete environment variables:', 'red')
    missing.forEach((varName) => {
      log(`   - ${varName}`, 'red')
    })
    log('\nPlease set these variables in .env.local', 'yellow')
    return false
  }

  if (warnings.length > 0) {
    log('⚠️  Warnings:', 'yellow')
    warnings.forEach((warning) => {
      log(`   - ${warning}`, 'yellow')
    })
  }

  log('✅ All required environment variables are set!', 'green')
  log('\nConfiguration:', 'blue')
  log(`   NEXTAUTH_URL: ${env.NEXTAUTH_URL}`, 'blue')
  log(`   NEXTAUTH_SECRET: ${env.NEXTAUTH_SECRET.substring(0, 20)}...`, 'blue')
  log(`   SPOTIFY_CLIENT_ID: ${env.SPOTIFY_CLIENT_ID.substring(0, 20)}...`, 'blue')
  log(`   SUPABASE_URL: ${env.NEXT_PUBLIC_SUPABASE_URL}`, 'blue')
  
  return true
}

function generateNewSecret() {
  const secret = generateSecret()
  log('\n🔑 Generated new NEXTAUTH_SECRET:', 'green')
  log(`   ${secret}\n`, 'magenta')
  log('Add this to your .env.local file:', 'blue')
  log(`   NEXTAUTH_SECRET=${secret}\n`, 'blue')
}

// Main
const args = process.argv.slice(2)

if (args.includes('--generate-secret')) {
  generateNewSecret()
} else {
  const success = checkEnvFile()
  process.exit(success ? 0 : 1)
}
