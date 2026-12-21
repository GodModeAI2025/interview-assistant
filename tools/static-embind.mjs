/* global throwBindingError, runDestructors, __emval_lookupTypes, __emval_addMethodCaller, getBinary, wasmBinaryFile */
// Statische Adapter für die Embind-Schnittstelle aus vosk-browser 0.0.8.
// Die Funktionskörper werden beim Bauen in den Namensraum des Runtimes eingesetzt.
// So bleibt die Ausführung dynamisch gebauter JavaScript-Texte komplett ausgeschaltet.
function craftInvokerFunction(humanName, types, classType, call, target) {
  const first = types[1] !== null && classType !== null ? 1 : 2
  const args = types.slice(first)
  const dynamic = args.some((t) => t.destructorFunction === undefined)
  return function (...values) {
    if (values.length !== types.length - 2) throwBindingError('Invalid argument count for ' + humanName)
    if (first === 1) values.unshift(this)
    const stack = dynamic ? [] : null
    const converted = []
    let result
    try {
      for (let i = 0; i < values.length; i++) converted.push(args[i].toWireType(stack, values[i]))
      result = call(target, ...converted)
    } finally {
      if (dynamic) runDestructors(stack)
      else for (let i = 0; i < converted.length; i++) args[i].destructorFunction?.(converted[i])
    }
    if (types[0].name !== 'void') return types[0].fromWireType(result)
  }
}
function __emval_get_method_caller(count, ids) {
  const types = __emval_lookupTypes(count, ids)
  return __emval_addMethodCaller(function (handle, name, destructors, ptr) {
    const args = []
    for (const t of types.slice(1)) {
      args.push(t.readValueFromPointer(ptr))
      ptr += t.argPackAdvance
    }
    const result = handle[name](...args)
    for (let i = 1; i < types.length; i++) types[i].deleteObject?.(args[i - 1])
    if (!types[0].isVoid) return types[0].toWireType(destructors, result)
  })
}
export function staticAdapters(raw) {
  const swap = (start, end, fn) => {
    const a = raw.indexOf('function ' + start + '('),
      b = raw.indexOf('function ' + end + '(', a + 1)
    if (a < 0 || b <= a) throw Error('Unerwartete Version für ' + start)
    raw = raw.slice(0, a) + fn.toString() + raw.slice(b)
  }
  swap('getBinaryPromise', 'createWasm', function getBinaryPromise() {
    return Promise.resolve(getBinary(wasmBinaryFile))
  })
  swap('craftInvokerFunction', 'heap32VectorToArray', craftInvokerFunction)
  swap('__emval_get_method_caller', '__emval_incref', __emval_get_method_caller)
  if (/new_\(Function|new Function\(|\beval\(/.test(raw))
    throw Error('Dynamischer Konstruktor in der Sprachlaufzeit.')
  return raw
}
