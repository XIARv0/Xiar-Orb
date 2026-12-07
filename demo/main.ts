import { mountXiarOrb, voicePlayer } from '../src/index'

mountXiarOrb(document.getElementById('orb')!)

const file = document.getElementById('file') as HTMLInputElement
document.getElementById('pick')!.addEventListener('click', () => file.click())
document.getElementById('stop')!.addEventListener('click', () => voicePlayer.stop())
file.addEventListener('change', () => { if (file.files?.[0]) void voicePlayer.play(file.files[0]); file.value = '' })
window.addEventListener('dragover', (e) => e.preventDefault())
window.addEventListener('drop', (e) => {
  e.preventDefault()
  const clip = e.dataTransfer?.files?.[0]
  if (clip) void voicePlayer.play(clip)
})
