'use strict';

const logger = {
    info: function (str: any) {
        console.log(new Date().toISOString() + ' [INF] ' + processInput(str));
    },
    warn: function (str: any) {
        console.warn(new Date().toISOString() + ' [WRN] ' + processInput(str));
    },
    error: function (str: any) {
        console.error(new Date().toISOString() + ' [ERR] ' + processInput(str));
    },
};

function processInput(str: any) {
    if (str instanceof Error) return str.stack || str.message;
    if (typeof str === 'object') return JSON.stringify(str);
    return String(str);
}

export { logger };
