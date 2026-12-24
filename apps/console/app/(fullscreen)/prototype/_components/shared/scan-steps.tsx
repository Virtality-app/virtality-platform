// PROTOTYPE: throwaway.

const STEPS = [
  'Put the headset on yourself.',
  'Follow the steps it shows you to scan the room.',
  'Keep it on until it says the scan is done.',
]

const ScanSteps = () => (
  <ol className='flex flex-col gap-3 text-lg'>
    {STEPS.map((step, index) => (
      <li key={step} className='flex gap-4'>
        <span className='text-muted-foreground w-4 shrink-0 tabular-nums'>
          {index + 1}
        </span>
        {step}
      </li>
    ))}
  </ol>
)

export default ScanSteps
