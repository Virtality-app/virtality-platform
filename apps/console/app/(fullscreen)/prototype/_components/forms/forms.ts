// PROTOTYPE: throwaway. The same 14 Google Forms as today, described by what
// tells them apart.
export type Who = 'clinician' | 'vr' | 'no-vr'
export type When =
  | 'before-treatment'
  | 'after-treatment'
  | 'before-session'
  | 'after-session'
export type Lang = 'Greek' | 'English'
export type Form = { who: Who; when: When; lang: Lang; url: string }

export const FORMS: Form[] = [
  {
    who: 'clinician',
    when: 'before-treatment',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeCY5_by7rR1NOaf9uCfTm6LgG2S6i85dGvOV_Q-UB975Zvbw/viewform?embedded=true',
  },
  {
    who: 'clinician',
    when: 'after-treatment',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeh-9a_uWOGRvvzgC7-vdetjswT1CT-d2qhb0gAqz_DyWmtMA/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'before-treatment',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSfHpThUv1nb8Z8_sit77bbhKd-TrYVacdWufWU_VeVeGTM33g/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'after-treatment',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeoq09Dx1XKg0mRYtWExssufH9wvOvDJwcuU-bVkLnKRZB4GA/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'before-session',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSfA5yZ64PDCoi2KSaYGnNfMLABqesf_18vuKbxMjfKqAVn-Eg/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'after-session',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeEVEAH5ziwvWVH_odJlZEvjDOQiWZGzz9GiExR5UJrqINLNQ/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'before-treatment',
    lang: 'English',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSe2N0_-g3LQVtw6DEbOkMBHrVd9NDY6QKiStRYrPppEgYelAg/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'after-treatment',
    lang: 'English',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSedmftagfuDz4vcqAmCkc6hR-q1EN8uKwogbhgotnKtuO0kgg/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'before-session',
    lang: 'English',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSfy1h2CLt-f9_x0IPaYwX1UcjcviHUBJCzQLjUeRdudo2aC4g/viewform?embedded=true',
  },
  {
    who: 'vr',
    when: 'after-session',
    lang: 'English',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeQGoiXcg-2IwlZcr_OrWplibuiCxLG-Q3xUlzFGH7Fu_XVng/viewform?embedded=true',
  },
  {
    who: 'no-vr',
    when: 'before-treatment',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSePeGsRvV0gIwjkydYSdYlqAzk3jredDL2YQdQs3Q2PXS__EA/viewform?embedded=true',
  },
  {
    who: 'no-vr',
    when: 'after-treatment',
    lang: 'Greek',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSc9JvWsQc1o1tF_3-7ddLdWYY9_6P0h1rLYQB6ANdFchJxbOQ/viewform?embedded=true',
  },
  {
    who: 'no-vr',
    when: 'before-treatment',
    lang: 'English',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeTvwgoyQQPjExsIyYkLaYfVqeVGCgxzhZInP1ZZ-VCozGivA/viewform?embedded=true',
  },
  {
    who: 'no-vr',
    when: 'after-treatment',
    lang: 'English',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSfFutbegAgazlJe8cwuKNFpAmPUIbS_9qEWwgNTgRfrF2CEQA/viewform?embedded=true',
  },
]

export const WHO: { value: Who; label: string }[] = [
  { value: 'vr', label: 'A patient using VR' },
  { value: 'no-vr', label: 'A patient without VR' },
  { value: 'clinician', label: 'The clinician' },
]
export const WHEN: { value: When; label: string }[] = [
  { value: 'before-session', label: 'before the session' },
  { value: 'after-session', label: 'after the session' },
  { value: 'before-treatment', label: 'before the treatment' },
  { value: 'after-treatment', label: 'after the treatment' },
]
export const LANG: { value: Lang; label: string }[] = [
  { value: 'Greek', label: 'Greek' },
  { value: 'English', label: 'English' },
]
