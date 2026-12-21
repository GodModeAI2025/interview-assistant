// Häufige PCM-WAV-Dateien auch in Browsern ohne funktionierenden decodeAudioData-Pfad lesen.
// Alle Längen beziehen sich auf die tatsächlichen RIFF-Daten. Andere Codecs gehen an Web Audio.
export function pcmWave(buffer) {
  if (buffer.byteLength < 44) return null
  const view = new DataView(buffer)
  const u32 = (i) => view.getUint32(i, true),
    u16 = (i) => view.getUint16(i, true)
  const label = (i) => String.fromCharCode(...new Uint8Array(buffer, i, 4))
  if (label(0) !== 'RIFF' || label(8) !== 'WAVE') return null
  let format, rate, channels, align, bits, pcm, length
  for (let i = 12; i + 8 <= buffer.byteLength;) {
    const type = label(i),
      n = u32(i + 4)
    i += 8
    if (i + n > buffer.byteLength) return null
    if (type === 'fmt ' && n >= 16) {
      format = u16(i)
      channels = u16(i + 2)
      rate = u32(i + 4)
      align = u16(i + 12)
      bits = u16(i + 14)
      if (format === 65534 && n >= 40) format = u16(i + 24)
    }
    if (type === 'data') {
      pcm = i
      length = n
    }
    i += n + (n & 1)
  }
  if (
    !pcm ||
    !channels ||
    channels > 16 ||
    rate < 4000 ||
    rate > 192000 ||
    !length ||
    ![1, 3].includes(format) ||
    ![8, 16, 24, 32].includes(bits) ||
    align !== (bits / 8) * channels ||
    length % align ||
    (format === 3 && bits !== 32)
  )
    return null
  const frames = length / align,
    duration = frames / rate
  if (duration > 720) throw Error('Verwende einen Ausschnitt von höchstens 12 Minuten.')
  const mono = new Float32Array(frames)
  for (let i = 0; i < frames; i++) {
    let sum = 0
    for (let c = 0; c < channels; c++, pcm += bits / 8) {
      if (format === 3) sum += view.getFloat32(pcm, true)
      else if (bits === 8) sum += (view.getUint8(pcm) - 128) / 128
      else if (bits === 16) sum += view.getInt16(pcm, true) / 32768
      else if (bits === 24)
        sum += ((view.getUint16(pcm, true) << 8) | (view.getInt8(pcm + 2) << 24)) / 2147483648
      else sum += view.getInt32(pcm, true) / 2147483648
    }
    if (!Number.isFinite(sum)) throw Error('Die Audiodatei enthält ungültige Samples.')
    mono[i] = sum / channels
  }
  return { duration, length: frames, sampleRate: rate, numberOfChannels: 1, getChannelData: () => mono }
}
