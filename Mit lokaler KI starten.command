#!/bin/zsh
set -eu
cd -- "${0:A:h}"
for runner in "${commands[node]-}" /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.nvm/versions/node/v*/bin/node(NOn); do
  if [[ -x "$runner" && -f "$runner" ]] && "$runner" -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' ; then
    exec "$runner" tools/studio.mjs --open
  fi
done
print 'Für diesen optionalen Start brauchst du Node.js 22 oder neuer. Du kannst index.html direkt öffnen.'
exit 1
