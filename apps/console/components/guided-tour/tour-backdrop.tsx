/**
 * Dims the whole page behind a tour step that highlights nothing, such as a
 * video. Like the spotlight, it sits under dialogs and catches no clicks.
 */
const TourBackdrop = () => (
  <div
    aria-hidden
    className='pointer-events-none fixed inset-0 z-40 bg-black/45 transition-opacity duration-200'
  />
)

export default TourBackdrop
