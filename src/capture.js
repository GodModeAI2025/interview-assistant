class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.data = new Float32Array(3072)
    this.used = 0
    this.end = false
    this.port.onmessage = () => {
      this.end = true
      this.flush()
      this.port.postMessage(null)
    }
  }
  flush() {
    if (!this.used) return
    const a = this.data.slice(0, this.used)
    this.port.postMessage(a, [a.buffer])
    this.used = 0
  }
  process(inputs) {
    if (this.end) return false
    const channels = inputs[0]
    if (channels.length)
      for (let i = 0; i < channels[0].length; i++) {
        let total = 0
        for (const ch of channels) total += ch[i]
        this.data[this.used++] = total / channels.length
        if (this.used === this.data.length) this.flush()
      }
    return true
  }
}
registerProcessor('interview-capture', Capture)
