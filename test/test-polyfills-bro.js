"use strict";

var assert = require('assert').strict;

describe("Polyfill Object.groupBy (desde lib/polyfills-bro.js)", function () {
    it("instala Object.groupBy cuando no existe", function () {
        assert.equal(typeof Object.groupBy, "function");
        assert.ok(/Needed/.test(window["polyfills-bro"].groupBy), "lo instaló el polyfill, no es el nativo");
    });
    it("lanza TypeError si items es null/undefined", function () {
        assert.throws(function () { Object.groupBy(null, function () { return "k"; }); }, /Object\.groupBy called on null or undefined/);
        assert.throws(function () { Object.groupBy(undefined, function () { return "k"; }); }, /Object\.groupBy called on null or undefined/);
    });
    it("lanza TypeError si callback no es función", function () {
        assert.throws(function () { Object.groupBy([], null); }, /callback must be a function/);
        assert.throws(function () { Object.groupBy([], 123); }, /callback must be a function/);
    });
    it("rama ARRAY-LIKE: agrupa un array normal", function () {
        assert.deepEqual(JSON.parse(JSON.stringify(Object.groupBy([1, 2, 3, 2], function (n) { return String(n); }))), { "1": [1], "2": [2, 2], "3": [3] });
    });
    it("rama ARRAY-LIKE: respeta huecos (sparse) con `i in o`", function () {
        var a = [];
        a[0] = "a";
        a[2] = "b"; // hueco en el índice 1
        var seen = [];
        var out = Object.groupBy(a, function (_v, i) { seen.push(i); return "k"; });
        assert.deepEqual(seen, [0, 2]);
        assert.deepEqual(JSON.parse(JSON.stringify(out)), { k: ["a", "b"] });
    });
    it("rama ARRAY-LIKE: funciona con string", function () {
        assert.deepEqual(JSON.parse(JSON.stringify(Object.groupBy("aba", function (ch) { return ch; }))), { a: ["a", "a"], b: ["b"] });
    });
    it("rama ITERABLE: agrupa Set y pasa índice creciente", function () {
        var indices = [];
        var out = Object.groupBy(new Set(["a", "bb", "c"]), function (val, idx) { indices.push(idx); return String(val.length); });
        assert.deepEqual(indices, [0, 1, 2]);
        assert.deepEqual(JSON.parse(JSON.stringify(out)), { "1": ["a", "c"], "2": ["bb"] });
    });
    it("rama PLAIN-OBJECT: agrupa solo own properties", function () {
        var base = Object.create({ inherited: 99 });
        base.a = 1; base.b = 2; base.c = 1;
        var seen = [];
        var out = Object.groupBy(base, function (v, idx) { seen.push(idx); return String(v); });
        assert.deepEqual(seen, [0, 1, 2]);
        assert.deepEqual(JSON.parse(JSON.stringify(out)), { "1": [1, 1], "2": [2] });
        assert.ok("inherited" in base, "setup heredado incorrecto");
    });
    it("convierte la clave a string (callback devuelve números)", function () {
        assert.deepEqual(JSON.parse(JSON.stringify(Object.groupBy([10, 11, 12], function (n) { return n % 2; }))), { "0": [10, 12], "1": [11] });
    });
    it("devuelve {} para colecciones vacías", function () {
        assert.equal(JSON.stringify(Object.groupBy([], function () { return "k"; })), "{}");
        assert.equal(JSON.stringify(Object.groupBy(new Set(), function () { return "k"; })), "{}");
        assert.equal(JSON.stringify(Object.groupBy({}, function () { return "k"; })), "{}");
    });
});
