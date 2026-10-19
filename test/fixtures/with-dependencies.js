"use strict";

define("withDependencies", ["require", "exports", "explicitName"], function(require, exports, explicitName){
    exports.explicitKind = explicitName.kind;
    exports.deducedKind = require("deduced-name").kind;
});

define("objectModule", {value: 42});
