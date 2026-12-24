// PROTOTYPE: throwaway. The celebration scene of the Checkout Success Page.
'use client'

import { Canvas } from '@react-three/fiber'
import { CheckoutSuccessCelebration } from '@/components/checkout-success/checkout-success-celebration'

const GuideCrystal = () => (
  <Canvas
    className='size-full bg-transparent'
    camera={{ position: [0, 0, 4.5], fov: 45 }}
    gl={{ alpha: true, antialias: true }}
    // Its own size, not the size it is scaled to while flying.
    resize={{ offsetSize: true, scroll: false }}
  >
    <CheckoutSuccessCelebration intent='subscribe' />
  </Canvas>
)

export default GuideCrystal
