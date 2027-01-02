import { VERSION } from '../src/config/version.ts';
/** Mete jugable/index.html en una app de Android: jugable/Dorsal.apk. Usa el SDK de esta PC, sin descargar nada. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawIcon } from './logo.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const sdk = process.env.ANDROID_HOME ?? 'C:/Android/Sdk';
const last = (dir: string) => join(dir, readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)!);
const tools = last(join(sdk, 'build-tools'));
const platform = join(last(join(sdk, 'platforms')), 'android.jar');
const jdk = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin') : '';
const run = (file: string, ...args: string[]) => execFileSync(file, args, { stdio: ['ignore', 'ignore', 'inherit'] });
const java = (jar: string, main: string, ...args: string[]) => run(join(jdk, 'java'), '-cp', join(tools, 'lib', jar), main, ...args);

const app = join(root, 'android');
const out = join(app, 'build');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
mkdirSync(join(out, 'classes'));
copyFileSync(join(root, 'jugable/index.html'), join(out, 'assets/index.html'));

drawIcon();
run(join(tools, 'aapt2'), 'compile', '--dir', join(app, 'res'), '-o', join(out, 'res.zip'));
// El número de versión sube solo, para instalar encima sin perder la partida.
run(join(tools, 'aapt2'), 'link', '-I', platform, '--manifest', join(app, 'AndroidManifest.xml'), '-A', join(out, 'assets'), '--min-sdk-version', '28', '--target-sdk-version', '34',
  '--version-code', String(Math.floor(Date.now() / 60_000)), '--version-name', VERSION, '-o', join(out, 'base.apk'), join(out, 'res.zip'));
run(join(jdk, 'javac'), '-encoding', 'UTF-8', '-Xlint:-options', '-nowarn', '--release', '11', '-cp', platform, '-d', join(out, 'classes'), join(app, 'src/fc/ballszn/app/Link.java'), join(app, 'src/fc/ballszn/app/MainActivity.java'));
const classes = join(out, 'classes/fc/ballszn/app');
java('d8.jar', 'com.android.tools.r8.D8', '--min-api', '28', '--lib', platform, '--output', out, ...readdirSync(classes).map((f) => join(classes, f)));
run(join(jdk, 'jar'), '--update', '--file', join(out, 'base.apk'), '-C', out, 'classes.dex');
run(join(tools, 'zipalign'), '-f', '4', join(out, 'base.apk'), join(out, 'alineada.apk'));
// La firma es solo para tu uso. Guárdala: con otra distinta, el teléfono no deja actualizar.
const key = join(app, 'firma.keystore');
if (!existsSync(key)) run(join(jdk, 'keytool'), '-genkeypair', '-keystore', key, '-storepass', 'android', '-keypass', 'android', '-alias', 'ballszn', '-dname', 'CN=BallSZN FC', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000');
const apk = join(root, 'jugable/Dorsal.apk');
java('apksigner.jar', 'com.android.apksigner.ApkSignerTool', 'sign', '--ks', key, '--ks-pass', 'pass:android', '--out', apk, join(out, 'alineada.apk'));
rmSync(`${apk}.idsig`, { force: true });
console.log('jugable/Dorsal.apk');
