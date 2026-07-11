import { useState, useEffect } from 'react'
import { SunIcon, MoonIcon, CloudIcon } from '@heroicons/react/24/outline'

interface Greeting {
  text: string;
  Icon: React.ComponentType<{ className?: string }>;
}

// 1. Static definitions to prevent recreating objects on every render
const GREETINGS = {
  morning: { text: 'Good morning', Icon: SunIcon },
  afternoon: { text: 'Good afternoon', Icon: CloudIcon },
  evening: { text: 'Good evening', Icon: MoonIcon },
  night: { text: 'Good night', Icon: MoonIcon },
} as const;

// 2. Pure O(1) calculation — fast, testable, and runs instantly
function getGreeting(): Greeting {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return GREETINGS.morning
  if (hour >= 12 && hour < 17) return GREETINGS.afternoon
  if (hour >= 17 && hour < 22) return GREETINGS.evening
  return GREETINGS.night
}

export default function Greeting() {
  const [greeting, setGreeting] = useState<Greeting>(getGreeting)

useEffect(() => {
  let timeoutId: ReturnType<typeof setTimeout>;

  function scheduleNextUpdate() {
    const now = new Date()
    const currentHour = now.getHours()
    
    let nextTargetHour = 5;
    if (currentHour >= 5 && currentHour < 12) nextTargetHour = 12
    else if (currentHour >= 12 && currentHour < 17) nextTargetHour = 17
    else if (currentHour >= 17 && currentHour < 22) nextTargetHour = 22

    const targetDate = new Date(now)
    if (nextTargetHour <= currentHour) {
      targetDate.setDate(targetDate.getDate() + 1)
    }
    targetDate.setHours(nextTargetHour, 0, 0, 0)
    
    const msUntilChange = targetDate.getTime() - now.getTime()

    timeoutId = setTimeout(() => {
      setGreeting(getGreeting())
      scheduleNextUpdate()
    }, msUntilChange)
  }

  scheduleNextUpdate()
  return () => clearTimeout(timeoutId)
}, [])

  return (
    <div className="flex my-1 items-center gap-3 ">
      <div className='flex gap-2'>
        <h1 className="text-md font-bold text-text-hi font-display">
          {greeting.text}
        </h1>
      <greeting.Icon className="w-6 h-6 text-amber" />
       
      </div>
    </div>
  )
}