"use strict";

var assert = require('assert').strict;

/* eslint-disable global-require -- here `require` is require-bro's, each test calls it on purpose */

/** Loads require-bro in an iframe, after running `setup`, because what it does with window.require is decided on load. */
function loadInFrame(setup){
    return new Promise(function(resolve){
        var frame = document.createElement('iframe');
        frame.style.display = 'none';
        frame.srcdoc =
            '<script>window.addEventListener("error", function(event){ window.loadError = event.message; });<\/script>' +
            '<script>' + setup + '<\/script>' +
            '<script src="/local-instrumented/lib/require-bro.js"><\/script>';
        frame.onload = function(){ resolve(frame); };
        document.body.appendChild(frame);
    });
}

describe('require-bro', function(){
    describe('define', function(){
        it('con nombre explícito', function(){
            assert.deepEqual(require('explicitName'), {kind: 'explicit'});
            assert.equal(window.explicitName, require('explicitName'));
        });
        it('anónimo, con el nombre de window.globalModuleName (UMD de codenautas)', function(){
            assert.deepEqual(require('GlobalNamed'), {kind: 'named by globalModuleName'});
        });
        it('anónimo, con el nombre deducido del archivo del script', function(){
            assert.deepEqual(require('deduced-name'), {kind: 'deduced from the file'});
        });
        it('anónimo en un index.js, con el nombre de la carpeta salteando las de build', function(){
            assert.deepEqual(require('folder-name'), {kind: 'deduced from the folder'});
        });
        it('con dependencias require, exports y otros módulos', function(){
            assert.deepEqual(require('withDependencies'), {explicitKind: 'explicit', deducedKind: 'deduced from the file'});
        });
        it('con un objeto en lugar de una función', function(){
            assert.deepEqual(require('objectModule'), {value: 42});
        });
        it('sin función ni objeto da error', function(){
            assert.throws(function(){ define('withoutFactory', 42); }, /require-bro define miss factory Function or initial object/);
        });
    });
    describe('require', function(){
        it('encuentra globales que no usaron define, probando variantes del nombre', function(){
            assert.equal(require('plain-global'), window.PlainGlobal);
            assert.equal(require('./some/path/plain-global.js'), window.PlainGlobal);
            assert.equal(require('PlainGlobal'), window.PlainGlobal);
        });
        it('da error si el módulo no se cargó', function(){
            assert.throws(function(){ require('not-loaded'); }, /require-bro: module "not-loaded" not found/);
        });
    });
    describe('paquetes reales cargados por el navegador', function(){
        it('se resuelven entre sí con require', function(){
            assert.equal(require('type-store').i18n.messages.en.boolean.true, 'yes');
            assert.equal(typeof require('best-globals').date.today, 'function');
            assert.deepEqual(require('like-ar')({a: 1, b: 2}).map(function(x){ return x * 10; }).plain(), {a: 10, b: 20});
            var json4all = require('json4all');
            assert.ok(json4all.parse(json4all.stringify({d: new Date(Date.UTC(2020, 0, 2))})).d instanceof Date);
            assert.equal(new (require('big.js'))('0.1').plus('0.2').toString(), '0.3');
        });
    });
    describe('requireBroLogAll', function(){
        it('registra el uso de require-bro y cada define', function(){
            assert.ok(/\nusando require-bro/.test(window.requireBroLogAll.textContent));
            assert.ok(/\ndefine explicitName/.test(window.requireBroLogAll.textContent));
            assert.ok(/\ndefine deduced-name/.test(window.requireBroLogAll.textContent));
        });
    });
    describe('deduceModuleName', function(){
        // [url del script, nombre de modulo esperado]
        var casos = [
            // sufijos en el nombre del archivo
            ['http://localhost:1234/lib/mi-lib.js', 'mi-lib'],
            ['http://localhost:1234/lib/mi-lib.min.js', 'mi-lib'],
            ['http://localhost:1234/lib/mi-lib.umd.min.js', 'mi-lib'],
            ['http://localhost:1234/lib/mi-lib.umd.js', 'mi-lib'],
            // query string y fragmento
            ['http://localhost:1234/lib/mi-lib.js?v=123', 'mi-lib'],
            ['http://localhost:1234/lib/mi-lib.js#frag', 'mi-lib'],
            // index.js: el nombre viene del directorio
            ['http://localhost:1234/mi-lib/index.js', 'mi-lib'],
            ['http://localhost:1234/mi-lib/umd/index.js', 'mi-lib'],
            ['http://localhost:1234/mi-lib/dist/index.js', 'mi-lib'],
            ['http://localhost:1234/mi-lib/lib/index.js', 'mi-lib'],
            // directorios de build encadenados
            ['http://localhost:1234/mi-lib/dist/umd/index.js', 'mi-lib'],
            // index.js con sufijos
            ['http://localhost:1234/mi-lib/umd/index.min.js', 'mi-lib'],
            ['http://localhost:1234/mi-lib/umd/index.umd.min.js', 'mi-lib'],
            // sin directorio anterior al de build: queda el nombre del servidor
            ['http://servidor/umd/index.js', 'servidor'],
            ['https://cdn.midominio.com/umd/index.js', 'cdn.midominio.com'],
            // paquete dentro de node_modules
            ['http://localhost:1234/node_modules/foo/lib/index.js', 'foo'],
        ];
        it('deduce el nombre del modulo para cada forma de url', function(){
            assert.deepEqual(
                casos.map(function(caso){ return [caso[0], window.requireBro.deduceModuleName(caso[0])]; }),
                casos
            );
        });
    });
    describe('convivencia con Electron', function(){
        it('da error si ya hay un require de Electron', async function(){
            var frame = await loadInFrame('window.require = {cache: {electron: {}}};');
            assert.ok(/require-bro is incompatible here/.test(frame.contentWindow.loadError));
            document.body.removeChild(frame);
        });
        it('conserva un require anterior y lo usa primero', async function(){
            var frame = await loadInFrame(
                'window.module = {};' +
                'window.require = function(name){ if(name === "from-node") return "node module"; throw new Error("not in node"); };'
            );
            var win = frame.contentWindow;
            assert.equal(win.loadError, undefined);
            assert.equal(typeof win.FromElectron.require, 'function');
            assert.equal('module' in win, false);
            assert.equal(win.require('from-node'), 'node module');
            assert.throws(function(){ win.require('not-anywhere'); }, /require-bro: module "not-anywhere" not found/);
            document.body.removeChild(frame);
        });
    });
});
