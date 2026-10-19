"use strict";

(function codenautasModuleDefinition(root, name, factory) {
    /* global define */
    if(typeof root.globalModuleName !== 'string'){
        root.globalModuleName = name;
    }
    if(typeof exports === 'object' && typeof module === 'object'){
        module.exports = factory();
    }else if(typeof define === 'function' && define.amd){
        define(factory);
    }else if(typeof exports === 'object'){
        exports[root.globalModuleName] = factory();
    }else{
        root[root.globalModuleName] = factory();
    }
    root.globalModuleName = null;
})(this, 'GlobalNamed', function() {
    return {kind: "named by globalModuleName"};
});
