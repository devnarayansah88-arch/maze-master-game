import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { t as require_client } from "./react-vendor-DHHvMmJL.js";
import { A as Vector3, C as Quaternion, E as SRGBColorSpace, O as TOUCH, T as RingGeometry, a as require_jsx_runtime, b as MeshStandardMaterial, c as CanvasTexture, d as CylinderGeometry, f as Euler, g as Matrix4, h as MathUtils, i as useThree, j as require_react, k as Vector2, l as CircleGeometry, m as LatheGeometry, n as Canvas, o as PMREMGenerator, r as useFrame, t as OrbitControls, u as Color, v as MeshBasicMaterial, w as RepeatWrapping } from "./r3f-vendor-DHj0Xgo3.js";
import { n as RoomEnvironment, t as RoundedBoxGeometry } from "./three-core-ClKUUjHJ.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts).catch(() => {});
	}
})();
// node_modules/@capacitor/core/dist/index.js
var import_react$1 = /* @__PURE__ */ __toESM(require_react(), 1), import_react = /* @__PURE__ */ __toESM(require_react());
var import_client = /* @__PURE__ */ __toESM(require_client(), 1);
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var ExceptionCode;
(function(ExceptionCode) {
	/**
	* API is not implemented.
	*
	* This usually means the API can't be used because it is not implemented for
	* the current platform.
	*/
	ExceptionCode["Unimplemented"] = "UNIMPLEMENTED";
	/**
	* API is not available.
	*
	* This means the API can't be used right now because:
	*   - it is currently missing a prerequisite, such as network connectivity
	*   - it requires a particular platform or browser version
	*/
	ExceptionCode["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
var CapacitorException = class extends Error {
	constructor(message, code, data) {
		super(message);
		this.message = message;
		this.code = code;
		this.data = data;
	}
};
var getPlatformId = (win) => {
	var _a, _b;
	if (win === null || win === void 0 ? void 0 : win.androidBridge) return "android";
	else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) return "ios";
	else return "web";
};
var createCapacitor = (win) => {
	const capCustomPlatform = win.CapacitorCustomPlatform || null;
	const cap = win.Capacitor || {};
	const Plugins = cap.Plugins = cap.Plugins || {};
	const getPlatform = () => {
		return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
	};
	const isNativePlatform = () => getPlatform() !== "web";
	const isPluginAvailable = (pluginName) => {
		const plugin = registeredPlugins.get(pluginName);
		if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) return true;
		if (getPluginHeader(pluginName)) return true;
		return false;
	};
	const getPluginHeader = (pluginName) => {
		var _a;
		return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
	};
	const handleError = (err) => win.console.error(err);
	const registeredPlugins = /* @__PURE__ */ new Map();
	const registerPlugin = (pluginName, jsImplementations = {}) => {
		const registeredPlugin = registeredPlugins.get(pluginName);
		if (registeredPlugin) {
			console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
			return registeredPlugin.proxy;
		}
		const platform = getPlatform();
		const pluginHeader = getPluginHeader(pluginName);
		let jsImplementation;
		const loadPluginImplementation = async () => {
			if (!jsImplementation && platform in jsImplementations) jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
			else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
			return jsImplementation;
		};
		const createPluginMethod = (impl, prop) => {
			var _a, _b;
			if (pluginHeader) {
				const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
				if (methodHeader) {
					if (methodHeader.rtype === "promise") return (options) => cap.nativePromise(pluginName, prop.toString(), options);
					else return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
				} else if (impl) return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
			} else if (impl) return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
			else throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
		};
		const createPluginMethodWrapper = (prop) => {
			let remove;
			const wrapper = (...args) => {
				const p = loadPluginImplementation().then((impl) => {
					const fn = createPluginMethod(impl, prop);
					if (fn) {
						const p = fn(...args);
						remove = p === null || p === void 0 ? void 0 : p.remove;
						return p;
					} else throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
				});
				if (prop === "addListener") p.remove = async () => remove();
				return p;
			};
			wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
			Object.defineProperty(wrapper, "name", {
				value: prop,
				writable: false,
				configurable: false
			});
			return wrapper;
		};
		const addListener = createPluginMethodWrapper("addListener");
		const removeListener = createPluginMethodWrapper("removeListener");
		const addListenerNative = (eventName, callback) => {
			const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
			const remove = async () => {
				const callbackId = await call;
				await removeListener({
					eventName,
					callbackId
				});
			};
			const p = new Promise((resolve) => call.then(() => resolve({ remove })));
			p.remove = async () => {
				console.warn(`Using addListener() without 'await' is deprecated.`);
				await remove();
			};
			return p;
		};
		const proxy = new Proxy({}, { get(_, prop) {
			switch (prop) {
				case "$$typeof": return;
				case "toJSON": return () => ({});
				case "addListener": return pluginHeader ? addListenerNative : addListener;
				case "removeListener": return removeListener;
				default: return createPluginMethodWrapper(prop);
			}
		} });
		Plugins[pluginName] = proxy;
		registeredPlugins.set(pluginName, {
			name: pluginName,
			proxy,
			platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
		});
		return proxy;
	};
	if (!cap.convertFileSrc) cap.convertFileSrc = (filePath) => filePath;
	cap.getPlatform = getPlatform;
	cap.handleError = handleError;
	cap.isNativePlatform = isNativePlatform;
	cap.isPluginAvailable = isPluginAvailable;
	cap.registerPlugin = registerPlugin;
	cap.Exception = CapacitorException;
	cap.DEBUG = !!cap.DEBUG;
	cap.isLoggingEnabled = !!cap.isLoggingEnabled;
	return cap;
};
var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
var Capacitor = /*#__PURE__*/ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin = Capacitor.registerPlugin;
/**
* Base class web plugins should extend.
*/
var WebPlugin = class {
	constructor() {
		this.listeners = {};
		this.retainedEventArguments = {};
		this.windowListeners = {};
	}
	addListener(eventName, listenerFunc) {
		let firstListener = false;
		if (!this.listeners[eventName]) {
			this.listeners[eventName] = [];
			firstListener = true;
		}
		this.listeners[eventName].push(listenerFunc);
		const windowListener = this.windowListeners[eventName];
		if (windowListener && !windowListener.registered) this.addWindowListener(windowListener);
		if (firstListener) this.sendRetainedArgumentsForEvent(eventName);
		const remove = async () => this.removeListener(eventName, listenerFunc);
		return Promise.resolve({ remove });
	}
	async removeAllListeners() {
		this.listeners = {};
		for (const listener in this.windowListeners) this.removeWindowListener(this.windowListeners[listener]);
		this.windowListeners = {};
	}
	notifyListeners(eventName, data, retainUntilConsumed) {
		const listeners = this.listeners[eventName];
		if (!listeners) {
			if (retainUntilConsumed) {
				let args = this.retainedEventArguments[eventName];
				if (!args) args = [];
				args.push(data);
				this.retainedEventArguments[eventName] = args;
			}
			return;
		}
		listeners.forEach((listener) => listener(data));
	}
	hasListeners(eventName) {
		var _a;
		return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
	}
	registerWindowListener(windowEventName, pluginEventName) {
		this.windowListeners[pluginEventName] = {
			registered: false,
			windowEventName,
			pluginEventName,
			handler: (event) => {
				this.notifyListeners(pluginEventName, event);
			}
		};
	}
	unimplemented(msg = "not implemented") {
		return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
	}
	unavailable(msg = "not available") {
		return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
	}
	async removeListener(eventName, listenerFunc) {
		const listeners = this.listeners[eventName];
		if (!listeners) return;
		const index = listeners.indexOf(listenerFunc);
		if (index !== -1) this.listeners[eventName].splice(index, 1);
		if (!this.listeners[eventName].length) this.removeWindowListener(this.windowListeners[eventName]);
	}
	addWindowListener(handle) {
		window.addEventListener(handle.windowEventName, handle.handler);
		handle.registered = true;
	}
	removeWindowListener(handle) {
		if (!handle) return;
		window.removeEventListener(handle.windowEventName, handle.handler);
		handle.registered = false;
	}
	sendRetainedArgumentsForEvent(eventName) {
		const args = this.retainedEventArguments[eventName];
		if (!args) return;
		delete this.retainedEventArguments[eventName];
		args.forEach((arg) => {
			this.notifyListeners(eventName, arg);
		});
	}
};
/******** END WEB VIEW PLUGIN ********/
/******** COOKIES PLUGIN ********/
/**
* Safely web encode a string value (inspired by js-cookie)
* @param str The string value to encode
*/
var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
/**
* Safely web decode a string value (inspired by js-cookie)
* @param str The string value to decode
*/
var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb = class extends WebPlugin {
	async getCookies() {
		const cookies = document.cookie;
		const cookieMap = {};
		cookies.split(";").forEach((cookie) => {
			if (cookie.length <= 0) return;
			let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
			key = decode(key).trim();
			value = decode(value).trim();
			cookieMap[key] = value;
		});
		return cookieMap;
	}
	async setCookie(options) {
		try {
			const encodedKey = encode(options.key);
			const encodedValue = encode(options.value);
			const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
			const path = (options.path || "/").replace("path=", "");
			const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
			document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async deleteCookie(options) {
		try {
			document.cookie = `${options.key}=; Max-Age=0`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearCookies() {
		try {
			const cookies = document.cookie.split(";") || [];
			for (const cookie of cookies) document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearAllCookies() {
		try {
			await this.clearCookies();
		} catch (error) {
			return Promise.reject(error);
		}
	}
};
registerPlugin("CapacitorCookies", { web: () => new CapacitorCookiesPluginWeb() });
/**
* Read in a Blob value and return it as a base64 string
* @param blob The blob value to convert to a base64 string
*/
var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => {
		const base64String = reader.result;
		resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
	};
	reader.onerror = (error) => reject(error);
	reader.readAsDataURL(blob);
});
/**
* Normalize an HttpHeaders map by lowercasing all of the values
* @param headers The HttpHeaders object to normalize
*/
var normalizeHttpHeaders = (headers = {}) => {
	const originalKeys = Object.keys(headers);
	return Object.keys(headers).map((k) => k.toLocaleLowerCase()).reduce((acc, key, index) => {
		acc[key] = headers[originalKeys[index]];
		return acc;
	}, {});
};
/**
* Builds a string of url parameters that
* @param params A map of url parameters
* @param shouldEncode true if you should encodeURIComponent() the values (true by default)
*/
var buildUrlParams = (params, shouldEncode = true) => {
	if (!params) return null;
	return Object.entries(params).reduce((accumulator, entry) => {
		const [key, value] = entry;
		let encodedValue;
		let item;
		if (Array.isArray(value)) {
			item = "";
			value.forEach((str) => {
				encodedValue = shouldEncode ? encodeURIComponent(str) : str;
				item += `${key}=${encodedValue}&`;
			});
			item.slice(0, -1);
		} else {
			encodedValue = shouldEncode ? encodeURIComponent(value) : value;
			item = `${key}=${encodedValue}`;
		}
		return `${accumulator}&${item}`;
	}, "").substr(1);
};
/**
* Build the RequestInit object based on the options passed into the initial request
* @param options The Http plugin options
* @param extra Any extra RequestInit values
*/
var buildRequestInit = (options, extra = {}) => {
	const output = Object.assign({
		method: options.method || "GET",
		headers: options.headers
	}, extra);
	const type = normalizeHttpHeaders(options.headers)["content-type"] || "";
	if (typeof options.data === "string") output.body = options.data;
	else if (type.includes("application/x-www-form-urlencoded")) {
		const params = new URLSearchParams();
		for (const [key, value] of Object.entries(options.data || {})) params.set(key, value);
		output.body = params.toString();
	} else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
		const form = new FormData();
		if (options.data instanceof FormData) options.data.forEach((value, key) => {
			form.append(key, value);
		});
		else for (const key of Object.keys(options.data)) form.append(key, options.data[key]);
		output.body = form;
		const headers = new Headers(output.headers);
		headers.delete("content-type");
		output.headers = headers;
	} else if (type.includes("application/json") || typeof options.data === "object") output.body = JSON.stringify(options.data);
	return output;
};
var CapacitorHttpPluginWeb = class extends WebPlugin {
	/**
	* Perform an Http request given a set of options
	* @param options Options to build the HTTP request
	*/
	async request(options) {
		const requestInit = buildRequestInit(options, options.webFetchExtra);
		const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
		const url = urlParams ? `${options.url}?${urlParams}` : options.url;
		const response = await fetch(url, requestInit);
		const contentType = response.headers.get("content-type") || "";
		let { responseType = "text" } = response.ok ? options : {};
		if (contentType.includes("application/json")) responseType = "json";
		let data;
		let blob;
		switch (responseType) {
			case "arraybuffer":
			case "blob":
				blob = await response.blob();
				data = await readBlobAsBase64(blob);
				break;
			case "json":
				data = await response.json();
				break;
			default: data = await response.text();
		}
		const headers = {};
		response.headers.forEach((value, key) => {
			headers[key] = value;
		});
		return {
			data,
			headers,
			status: response.status,
			url: response.url
		};
	}
	/**
	* Perform an Http GET request given a set of options
	* @param options Options to build the HTTP request
	*/
	async get(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
	}
	/**
	* Perform an Http POST request given a set of options
	* @param options Options to build the HTTP request
	*/
	async post(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
	}
	/**
	* Perform an Http PUT request given a set of options
	* @param options Options to build the HTTP request
	*/
	async put(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
	}
	/**
	* Perform an Http PATCH request given a set of options
	* @param options Options to build the HTTP request
	*/
	async patch(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
	}
	/**
	* Perform an Http DELETE request given a set of options
	* @param options Options to build the HTTP request
	*/
	async delete(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
	}
};
registerPlugin("CapacitorHttp", { web: () => new CapacitorHttpPluginWeb() });
/******** END HTTP PLUGIN ********/
/******** SYSTEM BARS PLUGIN ********/
/**
* Available status bar styles.
*/
var SystemBarsStyle;
(function(SystemBarsStyle) {
	/**
	* Light system bar content on a dark background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Dark"] = "DARK";
	/**
	* For dark system bar content on a light background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Light"] = "LIGHT";
	/**
	* The style is based on the device appearance or the underlying content.
	* If the device is using Dark mode, the system bars content will be light.
	* If the device is using Light mode, the system bars content will be dark.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Default"] = "DEFAULT";
})(SystemBarsStyle || (SystemBarsStyle = {}));
/**
* Available system bar types.
*/
var SystemBarType;
(function(SystemBarType) {
	/**
	* The top status bar on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["StatusBar"] = "StatusBar";
	/**
	* The navigation bar (or gesture bar on iOS) on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["NavigationBar"] = "NavigationBar";
})(SystemBarType || (SystemBarType = {}));
var SystemBarsPluginWeb = class extends WebPlugin {
	async setStyle() {
		this.unavailable("not available for web");
	}
	async setAnimation() {
		this.unavailable("not available for web");
	}
	async show() {
		this.unavailable("not available for web");
	}
	async hide() {
		this.unavailable("not available for web");
	}
};
registerPlugin("SystemBars", { web: () => new SystemBarsPluginWeb() });
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
var __vitePreloadThunk = (factory, deps, importerUrl) => __vitePreload(factory, deps, importerUrl).then((thunk) => thunk?.());
// node_modules/@capacitor/app/dist/esm/index.js
var App$1 = registerPlugin("App", { web: () => __vitePreloadThunk(() => import("./web-DMz0Qkpb.js").then((m) => () => new m.AppWeb()), []) });
// src/game/types.ts
var DEFAULT_SETTINGS = {
	sfxEnabled: true,
	musicEnabled: false,
	theme: "walnut",
	cameraPreset: "iso",
	showLegalMoves: true,
	showPathHint: false
};
// src/game/rules.ts
var GOAL_ROW = {
	blue: 0,
	red: 8
};
var START_POS = {
	blue: {
		row: 8,
		col: 4
	},
	red: {
		row: 0,
		col: 4
	}
};
var ORTHO_DIRS = [
	[-1, 0],
	[1, 0],
	[0, -1],
	[0, 1]
];
var BFS_QUEUE = /* @__PURE__ */ new Int16Array(81);
var BFS_DIST = /* @__PURE__ */ new Int16Array(81);
function otherPlayer(player) {
	return player === "blue" ? "red" : "blue";
}
function isSameCoord(a, b) {
	return a.row === b.row && a.col === b.col;
}
function isInsideBoard(row, col) {
	return row >= 0 && row < 9 && col >= 0 && col < 9;
}
function isInsideWallGrid(row, col) {
	return row >= 0 && row < 8 && col >= 0 && col < 8;
}
function createInitialGameState(now = Date.now()) {
	return {
		positions: {
			blue: { ...START_POS.blue },
			red: { ...START_POS.red }
		},
		wallsLeft: {
			blue: 10,
			red: 10
		},
		walls: [],
		turn: "blue",
		turnCount: 0,
		winner: null,
		lastAction: null,
		history: [],
		startedAt: now,
		endedAt: null
	};
}
function buildWallGrid(walls) {
	const h = /* @__PURE__ */ new Uint8Array(64);
	const v = /* @__PURE__ */ new Uint8Array(64);
	for (let i = 0; i < walls.length; i++) {
		const w = walls[i];
		const idx = w.row * 8 + w.col;
		if (w.orientation === "H") h[idx] = 1;
		else v[idx] = 1;
	}
	return {
		h,
		v
	};
}
/**
* Checks whether movement between two orthogonally adjacent cells is blocked by a wall.
*/
function isEdgeBlockedInGrid(grid, r1, c1, r2, c2) {
	if (r1 === r2) {
		const minC = c1 < c2 ? c1 : c2;
		if (minC < 0 || minC >= 8) return true;
		if (r1 < 8 && grid.v[r1 * 8 + minC] === 1) return true;
		if (r1 - 1 >= 0 && grid.v[(r1 - 1) * 8 + minC] === 1) return true;
		return false;
	} else {
		const minR = r1 < r2 ? r1 : r2;
		if (minR < 0 || minR >= 8) return true;
		if (c1 < 8 && grid.h[minR * 8 + c1] === 1) return true;
		if (c1 - 1 >= 0 && grid.h[minR * 8 + (c1 - 1)] === 1) return true;
		return false;
	}
}
function getLegalMovesFromGrid(grid, pos, oppPos) {
	const moves = [];
	const { row: r, col: c } = pos;
	for (let i = 0; i < 4; i++) {
		const dr = ORTHO_DIRS[i][0];
		const dc = ORTHO_DIRS[i][1];
		const nr = r + dr;
		const nc = c + dc;
		if (!isInsideBoard(nr, nc)) continue;
		if (isEdgeBlockedInGrid(grid, r, c, nr, nc)) continue;
		if (nr === oppPos.row && nc === oppPos.col) {
			const jr = nr + dr;
			const jc = nc + dc;
			if (isInsideBoard(jr, jc) && !isEdgeBlockedInGrid(grid, nr, nc, jr, jc)) moves.push({
				row: jr,
				col: jc
			});
			else {
				const sideDirs = dr !== 0 ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
				for (let s = 0; s < 2; s++) {
					const sr = nr + sideDirs[s][0];
					const sc = nc + sideDirs[s][1];
					if (isInsideBoard(sr, sc) && !(sr === oppPos.row && sc === oppPos.col) && !(sr === pos.row && sc === pos.col) && !isEdgeBlockedInGrid(grid, nr, nc, sr, sc)) moves.push({
						row: sr,
						col: sc
					});
				}
			}
		} else moves.push({
			row: nr,
			col: nc
		});
	}
	return moves;
}
function getLegalMoves(state, player = state.turn) {
	return getLegalMovesFromGrid(buildWallGrid(state.walls), state.positions[player], state.positions[otherPlayer(player)]);
}
function isValidPawnMove(state, player, to) {
	if (state.winner !== null) return false;
	if (!isInsideBoard(to.row, to.col)) return false;
	if (isSameCoord(to, state.positions[otherPlayer(player)])) return false;
	return getLegalMoves(state, player).some((m) => m.row === to.row && m.col === to.col);
}
/**
* Classifies a pawn move from the player's current square using the single movement engine.
*/
function classifyPawnMove(state, player, to) {
	if (!isValidPawnMove(state, player, to)) return "illegal";
	const from = state.positions[player];
	const dr = Math.abs(to.row - from.row);
	const dc = Math.abs(to.col - from.col);
	if (dr + dc === 1) return "step";
	if (dr === 2 || dc === 2) return "jump";
	if (dr === 1 && dc === 1) return "diagonal";
	return "illegal";
}
/**
* Fast BFS distance from start coordinate to any cell on goalRow.
* Returns -1 if no path exists.
*/
function getShortestPathDistanceInGrid(grid, start, goalRow) {
	if (start.row === goalRow) return 0;
	BFS_DIST.fill(-1);
	const startIdx = start.row * 9 + start.col;
	BFS_DIST[startIdx] = 0;
	let head = 0;
	let tail = 0;
	BFS_QUEUE[tail++] = startIdx;
	while (head < tail) {
		const curr = BFS_QUEUE[head++];
		const r = curr / 9 | 0;
		const c = curr - r * 9;
		const nextDist = BFS_DIST[curr] + 1;
		if (r > 0 && !isEdgeBlockedInGrid(grid, r, c, r - 1, c)) {
			const nIdx = curr - 9;
			if (BFS_DIST[nIdx] === -1) {
				if (r - 1 === goalRow) return nextDist;
				BFS_DIST[nIdx] = nextDist;
				BFS_QUEUE[tail++] = nIdx;
			}
		}
		if (r < 8 && !isEdgeBlockedInGrid(grid, r, c, r + 1, c)) {
			const nIdx = curr + 9;
			if (BFS_DIST[nIdx] === -1) {
				if (r + 1 === goalRow) return nextDist;
				BFS_DIST[nIdx] = nextDist;
				BFS_QUEUE[tail++] = nIdx;
			}
		}
		if (c > 0 && !isEdgeBlockedInGrid(grid, r, c, r, c - 1)) {
			const nIdx = curr - 1;
			if (BFS_DIST[nIdx] === -1) {
				BFS_DIST[nIdx] = nextDist;
				BFS_QUEUE[tail++] = nIdx;
			}
		}
		if (c < 8 && !isEdgeBlockedInGrid(grid, r, c, r, c + 1)) {
			const nIdx = curr + 1;
			if (BFS_DIST[nIdx] === -1) {
				BFS_DIST[nIdx] = nextDist;
				BFS_QUEUE[tail++] = nIdx;
			}
		}
	}
	return -1;
}
function getShortestPathDistance(walls, start, player) {
	return getShortestPathDistanceInGrid(buildWallGrid(walls), start, GOAL_ROW[player]);
}
/**
* Full shortest path from start to player's goal row (including start).
*/
function getShortestPath(walls, start, player) {
	return getShortestPathInGrid(buildWallGrid(walls), start, GOAL_ROW[player]);
}
function getShortestPathInGrid(grid, start, goalRow) {
	if (start.row === goalRow) return [{ ...start }];
	const parent = /* @__PURE__ */ new Int16Array(81);
	parent.fill(-1);
	const visited = /* @__PURE__ */ new Uint8Array(81);
	const startIdx = start.row * 9 + start.col;
	visited[startIdx] = 1;
	let head = 0;
	let tail = 0;
	BFS_QUEUE[tail++] = startIdx;
	const dirs = goalRow < start.row ? [
		[-1, 0],
		[0, -1],
		[0, 1],
		[1, 0]
	] : [
		[1, 0],
		[0, -1],
		[0, 1],
		[-1, 0]
	];
	let foundIdx = -1;
	while (head < tail && foundIdx === -1) {
		const curr = BFS_QUEUE[head++];
		const r = curr / 9 | 0;
		const c = curr - r * 9;
		for (let i = 0; i < 4; i++) {
			const nr = r + dirs[i][0];
			const nc = c + dirs[i][1];
			if (!isInsideBoard(nr, nc)) continue;
			if (isEdgeBlockedInGrid(grid, r, c, nr, nc)) continue;
			const nIdx = nr * 9 + nc;
			if (visited[nIdx]) continue;
			visited[nIdx] = 1;
			parent[nIdx] = curr;
			if (nr === goalRow) {
				foundIdx = nIdx;
				break;
			}
			BFS_QUEUE[tail++] = nIdx;
		}
	}
	if (foundIdx === -1) return [];
	const path = [];
	let idx = foundIdx;
	while (idx !== -1) {
		const r = idx / 9 | 0;
		const c = idx - r * 9;
		path.push({
			row: r,
			col: c
		});
		idx = parent[idx];
	}
	path.reverse();
	return path;
}
function canPlaceWallGeometry(grid, row, col, orientation) {
	if (!isInsideWallGrid(row, col)) return {
		valid: false,
		reason: "out_of_bounds"
	};
	const idx = row * 8 + col;
	if (grid.h[idx] === 1 || grid.v[idx] === 1) return {
		valid: false,
		reason: orientation === "H" && grid.h[idx] === 1 || orientation === "V" && grid.v[idx] === 1 ? "overlap" : "crossing"
	};
	if (orientation === "H") {
		if (col > 0 && grid.h[idx - 1] === 1) return {
			valid: false,
			reason: "overlap"
		};
		if (col < 7 && grid.h[idx + 1] === 1) return {
			valid: false,
			reason: "overlap"
		};
	} else {
		if (row > 0 && grid.v[idx - 8] === 1) return {
			valid: false,
			reason: "overlap"
		};
		if (row < 7 && grid.v[idx + 8] === 1) return {
			valid: false,
			reason: "overlap"
		};
	}
	return { valid: true };
}
function validateWallPlacementInGrid(grid, positions, row, col, orientation) {
	const geo = canPlaceWallGeometry(grid, row, col, orientation);
	if (!geo.valid) return geo;
	const idx = row * 8 + col;
	const arr = orientation === "H" ? grid.h : grid.v;
	arr[idx] = 1;
	const blueDist = getShortestPathDistanceInGrid(grid, positions.blue, GOAL_ROW.blue);
	const redDist = getShortestPathDistanceInGrid(grid, positions.red, GOAL_ROW.red);
	arr[idx] = 0;
	if (blueDist === -1) return {
		valid: false,
		reason: "blocks_blue"
	};
	if (redDist === -1) return {
		valid: false,
		reason: "blocks_red"
	};
	return { valid: true };
}
function validateWallPlacement(state, row, col, orientation, player = state.turn) {
	if (state.wallsLeft[player] <= 0) return {
		valid: false,
		reason: "no_walls_left"
	};
	return validateWallPlacementInGrid(buildWallGrid(state.walls), state.positions, row, col, orientation);
}
function applyAction(state, action, now = Date.now()) {
	if (state.winner !== null) return {
		nextState: state,
		ok: false,
		reason: "game_over"
	};
	const player = state.turn;
	const prevPos = { ...state.positions[player] };
	const prevWallsLeft = { ...state.wallsLeft };
	if (action.type === "move") {
		if (!isValidPawnMove(state, player, action.to)) return {
			nextState: state,
			ok: false,
			reason: "illegal_move"
		};
		const newPositions = {
			blue: { ...state.positions.blue },
			red: { ...state.positions.red }
		};
		newPositions[player] = {
			row: action.to.row,
			col: action.to.col
		};
		const won = action.to.row === GOAL_ROW[player];
		return {
			ok: true,
			nextState: {
				...state,
				positions: newPositions,
				turn: won ? player : otherPlayer(player),
				turnCount: state.turnCount + 1,
				winner: won ? player : null,
				lastAction: {
					player,
					action: {
						type: "move",
						to: { ...action.to }
					}
				},
				history: [...state.history, {
					player,
					action: {
						type: "move",
						to: { ...action.to }
					},
					prevPos,
					prevWallsLeft
				}],
				endedAt: won ? now : null
			}
		};
	} else {
		const { row, col, orientation } = action.wall;
		const validation = validateWallPlacement(state, row, col, orientation, player);
		if (!validation.valid) return {
			nextState: state,
			ok: false,
			reason: validation.reason
		};
		const newWall = {
			row,
			col,
			orientation,
			owner: player,
			placedAtTurn: state.turnCount + 1
		};
		const newWallsLeft = {
			...state.wallsLeft,
			[player]: state.wallsLeft[player] - 1
		};
		return {
			ok: true,
			nextState: {
				...state,
				walls: [...state.walls, newWall],
				wallsLeft: newWallsLeft,
				turn: otherPlayer(player),
				turnCount: state.turnCount + 1,
				lastAction: {
					player,
					action: {
						type: "wall",
						wall: {
							row,
							col,
							orientation
						}
					}
				},
				history: [...state.history, {
					player,
					action: {
						type: "wall",
						wall: {
							row,
							col,
							orientation
						}
					},
					prevPos,
					prevWallsLeft
				}]
			}
		};
	}
}
function undoLastTurn(state, steps = 1) {
	let current = state;
	for (let i = 0; i < steps; i++) {
		if (current.history.length === 0) break;
		const last = current.history[current.history.length - 1];
		const remainingHistory = current.history.slice(0, -1);
		const positions = {
			blue: { ...current.positions.blue },
			red: { ...current.positions.red }
		};
		let walls = current.walls;
		if (last.action.type === "move") positions[last.player] = { ...last.prevPos };
		else walls = walls.slice(0, -1);
		const prevLast = remainingHistory.length > 0 ? {
			player: remainingHistory[remainingHistory.length - 1].player,
			action: remainingHistory[remainingHistory.length - 1].action
		} : null;
		current = {
			...current,
			positions,
			walls,
			wallsLeft: { ...last.prevWallsLeft },
			turn: last.player,
			turnCount: Math.max(0, current.turnCount - 1),
			winner: null,
			lastAction: prevLast,
			history: remainingHistory,
			endedAt: null
		};
	}
	return current;
}
function wallValidationMessage(reason) {
	switch (reason) {
		case "no_walls_left": return "No walls remaining.";
		case "overlap": return "A wall already occupies this slot.";
		case "crossing": return "Walls cannot cross each other.";
		case "blocks_blue": return "Cannot block Blue’s last path to the goal.";
		case "blocks_red": return "Cannot block Red’s last path to the goal.";
		case "out_of_bounds": return "Wall must be placed inside the board.";
		default: return "Invalid wall position.";
	}
}
function isActionLegal(state, action, player = state.turn) {
	if (state.winner !== null) return false;
	if (action.type === "move") return isValidPawnMove(state, player, action.to);
	return validateWallPlacement(state, action.wall.row, action.wall.col, action.wall.orientation, player).valid;
}
// src/game/ai.ts
var INF = 1e5;
/**
* Returns recent positions visited by `player` (most recent first) to discourage oscillation.
*/
function getRecentPositions(state, player, limit = 6) {
	const recent = [];
	if (!Array.isArray(state.history)) return recent;
	for (let i = state.history.length - 1; i >= 0 && recent.length < limit; i--) {
		const entry = state.history[i];
		if (entry && entry.player === player && entry.action && entry.action.type === "move" && isValidCoord$1(entry.prevPos)) recent.push(entry.prevPos);
	}
	return recent;
}
function isValidPlayer$2(value) {
	return value === "blue" || value === "red";
}
function isValidCoord$1(value) {
	if (!value || typeof value !== "object") return false;
	const c = value;
	return typeof c.row === "number" && typeof c.col === "number" && Number.isInteger(c.row) && Number.isInteger(c.col) && c.row >= 0 && c.row <= 8 && c.col >= 0 && c.col <= 8;
}
function isValidWallEntry(value) {
	if (!value || typeof value !== "object") return false;
	const w = value;
	return typeof w.row === "number" && typeof w.col === "number" && Number.isInteger(w.row) && Number.isInteger(w.col) && w.row >= 0 && w.row < 8 && w.col >= 0 && w.col < 8 && (w.orientation === "H" || w.orientation === "V");
}
function isValidAIState(state) {
	if (!state || typeof state !== "object") return false;
	const s = state;
	if (s.winner !== null) return false;
	if (!isValidPlayer$2(s.turn)) return false;
	if (!s.positions || typeof s.positions !== "object") return false;
	if (!isValidCoord$1(s.positions.blue) || !isValidCoord$1(s.positions.red)) return false;
	if (s.positions.blue.row === s.positions.red.row && s.positions.blue.col === s.positions.red.col) return false;
	if (!s.wallsLeft || typeof s.wallsLeft !== "object") return false;
	if (typeof s.wallsLeft.blue !== "number" || !Number.isFinite(s.wallsLeft.blue) || typeof s.wallsLeft.red !== "number" || !Number.isFinite(s.wallsLeft.red)) return false;
	if (!Array.isArray(s.walls) || !s.walls.every(isValidWallEntry)) return false;
	if (!Array.isArray(s.history)) return false;
	return true;
}
function repetitionPenalty(target, recent) {
	let penalty = 0;
	for (let i = 0; i < recent.length; i++) if (recent[i].row === target.row && recent[i].col === target.col) penalty += i === 0 ? 4.5 : Math.max(.8, 2.5 - i * .4);
	return penalty;
}
/**
* Generates high-value candidate walls focused along both players' shortest paths,
* adjacent to pawns, and extending existing walls (far faster & stronger than checking all 128).
*/
function generateCandidateWalls(sim, perspective, maxCandidates, allowSelfDefense) {
	const active = sim.turn;
	if (sim.wallsLeft[active] <= 0 || maxCandidates <= 0) return [];
	const opp = otherPlayer(active);
	const myBaseDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
	const oppBaseDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
	const oppPath = getShortestPathInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
	const myPath = allowSelfDefense ? getShortestPathInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]) : [];
	const seen = /* @__PURE__ */ new Uint8Array(128);
	const candidates = [];
	const tryAdd = (row, col, orientation) => {
		if (!isInsideWallGrid(row, col)) return;
		const key = (row * 8 + col) * 2 + (orientation === "H" ? 0 : 1);
		if (seen[key]) return;
		seen[key] = 1;
		if (!canPlaceWallGeometry(sim.grid, row, col, orientation).valid) return;
		const idx = row * 8 + col;
		const arr = orientation === "H" ? sim.grid.h : sim.grid.v;
		arr[idx] = 1;
		const newMyDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
		const newOppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
		arr[idx] = 0;
		if (newMyDist === -1 || newOppDist === -1) return;
		const oppGain = newOppDist - oppBaseDist;
		const netGain = oppGain - (newMyDist - myBaseDist);
		const proximityBonus = Math.abs(row - sim.positions[opp].row) + Math.abs(col - sim.positions[opp].col) <= 3 ? .35 : 0;
		if (oppGain > 0 || allowSelfDefense && netGain >= 0 && Math.abs(row - sim.positions[active].row) <= 2) {
			const weight = active === perspective ? 1 : 1;
			candidates.push({
				row,
				col,
				orientation,
				impactScore: (netGain * 1.4 + oppGain * .4 + proximityBonus) * weight
			});
		}
	};
	for (let i = 0; i < Math.min(oppPath.length - 1, 9); i++) {
		const a = oppPath[i];
		const b = oppPath[i + 1];
		if (a.col === b.col) {
			const r = Math.min(a.row, b.row);
			tryAdd(r, a.col, "H");
			tryAdd(r, a.col - 1, "H");
		} else {
			const c = Math.min(a.col, b.col);
			tryAdd(a.row, c, "V");
			tryAdd(a.row - 1, c, "V");
		}
	}
	const opR = sim.positions[opp].row;
	const opC = sim.positions[opp].col;
	for (let dr = -2; dr <= 1; dr++) for (let dc = -2; dc <= 1; dc++) {
		tryAdd(opR + dr, opC + dc, "H");
		tryAdd(opR + dr, opC + dc, "V");
	}
	if (allowSelfDefense && myPath.length > 1) for (let i = 0; i < Math.min(myPath.length - 1, 3); i++) {
		const a = myPath[i];
		if (a.row > 0 && a.row < 8) {
			tryAdd(a.row, a.col, "V");
			tryAdd(a.row, a.col - 1, "V");
		}
	}
	candidates.sort((a, b) => b.impactScore - a.impactScore);
	return candidates.slice(0, maxCandidates);
}
/**
* Evaluates position from `perspective` player's point of view (higher is better).
*/
function evaluateSim(sim, perspective) {
	const opp = otherPlayer(perspective);
	if (sim.positions[perspective].row === GOAL_ROW[perspective]) return INF;
	if (sim.positions[opp].row === GOAL_ROW[opp]) return -1e5;
	const myDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[perspective], GOAL_ROW[perspective]);
	const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
	if (myDist === -1) return -99900;
	if (oppDist === -1) return 99900;
	let score = (oppDist - myDist) * 14;
	score += sim.turn === perspective ? 4.2 : -4.2;
	const myWalls = Math.max(0, sim.wallsLeft[perspective]);
	const oppWalls = Math.max(0, sim.wallsLeft[opp]);
	const myWallVal = myWalls * (3.1 + Math.min(oppDist, 8) * .2);
	const oppWallVal = oppWalls * (3.1 + Math.min(myDist, 8) * .2);
	score += myWallVal - oppWallVal;
	const centerBonus = (4 - Math.abs(sim.positions[perspective].col - 4)) * .35 - (4 - Math.abs(sim.positions[opp].col - 4)) * .35;
	score += centerBonus;
	const myMobility = getLegalMovesFromGrid(sim.grid, sim.positions[perspective], sim.positions[opp]).length;
	const oppMobility = getLegalMovesFromGrid(sim.grid, sim.positions[opp], sim.positions[perspective]).length;
	score += (myMobility - oppMobility) * .45;
	if (oppDist <= 2 && myDist > oppDist) score -= (3 - oppDist) * 10;
	if (myDist <= 2 && myDist < oppDist) score += (3 - myDist) * 10;
	return score;
}
function getOrderedMoves(sim, player, recentPositions) {
	const opp = otherPlayer(player);
	const moves = getLegalMovesFromGrid(sim.grid, sim.positions[player], sim.positions[opp]);
	const goal = GOAL_ROW[player];
	return moves.map((to) => {
		if (to.row === goal) return {
			to,
			score: -1e5
		};
		const rawDist = getShortestPathDistanceInGrid(sim.grid, to, goal);
		const safeDist = rawDist === -1 ? INF : rawDist;
		const rep = recentPositions ? repetitionPenalty(to, recentPositions) * .4 : 0;
		const centerPref = Math.abs(to.col - 4) * .01;
		return {
			to,
			score: safeDist + rep + centerPref
		};
	}).sort((a, b) => a.score - b.score).map((entry) => entry.to);
}
function alphabeta(sim, depth, alpha, beta, maximizing, perspective, maxWallsPerNode) {
	const opp = otherPlayer(perspective);
	if (sim.positions[perspective].row === GOAL_ROW[perspective]) return INF + depth;
	if (sim.positions[opp].row === GOAL_ROW[opp]) return -1e5 - depth;
	if (depth === 0) return evaluateSim(sim, perspective);
	const active = sim.turn;
	const moves = getOrderedMoves(sim, active);
	const walls = sim.wallsLeft[active] > 0 && maxWallsPerNode > 0 ? depth >= 2 ? generateCandidateWalls(sim, perspective, maxWallsPerNode, false) : generateCandidateWalls(sim, perspective, Math.max(2, Math.floor(maxWallsPerNode / 2)), false) : [];
	if (moves.length === 0 && walls.length === 0) return evaluateSim(sim, perspective);
	const prevPos = sim.positions[active];
	if (maximizing) {
		let best = -1e400;
		for (let i = 0; i < moves.length; i++) {
			sim.positions[active] = moves[i];
			sim.turn = otherPlayer(active);
			const val = alphabeta(sim, depth - 1, alpha, beta, false, perspective, maxWallsPerNode);
			sim.turn = active;
			sim.positions[active] = prevPos;
			if (val > best) best = val;
			if (best > alpha) alpha = best;
			if (beta <= alpha) return best;
		}
		if (sim.wallsLeft[active] > 0) for (let i = 0; i < walls.length; i++) {
			const w = walls[i];
			if (w.impactScore <= .25) continue;
			const idx = w.row * 8 + w.col;
			const arr = w.orientation === "H" ? sim.grid.h : sim.grid.v;
			arr[idx] = 1;
			sim.wallsLeft[active]--;
			sim.turn = otherPlayer(active);
			const val = alphabeta(sim, depth - 1, alpha, beta, false, perspective, maxWallsPerNode);
			sim.turn = active;
			sim.wallsLeft[active]++;
			arr[idx] = 0;
			if (val > best) best = val;
			if (best > alpha) alpha = best;
			if (beta <= alpha) return best;
		}
		return Number.isFinite(best) ? best : evaluateSim(sim, perspective);
	} else {
		let best = 1e400;
		for (let i = 0; i < moves.length; i++) {
			sim.positions[active] = moves[i];
			sim.turn = otherPlayer(active);
			const val = alphabeta(sim, depth - 1, alpha, beta, true, perspective, maxWallsPerNode);
			sim.turn = active;
			sim.positions[active] = prevPos;
			if (val < best) best = val;
			if (best < beta) beta = best;
			if (beta <= alpha) return best;
		}
		if (sim.wallsLeft[active] > 0) for (let i = 0; i < walls.length; i++) {
			const w = walls[i];
			if (w.impactScore <= .25) continue;
			const idx = w.row * 8 + w.col;
			const arr = w.orientation === "H" ? sim.grid.h : sim.grid.v;
			arr[idx] = 1;
			sim.wallsLeft[active]--;
			sim.turn = otherPlayer(active);
			const val = alphabeta(sim, depth - 1, alpha, beta, true, perspective, maxWallsPerNode);
			sim.turn = active;
			sim.wallsLeft[active]++;
			arr[idx] = 0;
			if (val < best) best = val;
			if (best < beta) beta = best;
			if (beta <= alpha) return best;
		}
		return Number.isFinite(best) ? best : evaluateSim(sim, perspective);
	}
}
function chooseEasyMove(state, aiPlayer, rng) {
	const sim = {
		grid: buildWallGrid(state.walls),
		positions: {
			blue: { ...state.positions.blue },
			red: { ...state.positions.red }
		},
		wallsLeft: { ...state.wallsLeft },
		turn: aiPlayer
	};
	const recent = getRecentPositions(state, aiPlayer);
	const moves = getOrderedMoves(sim, aiPlayer, recent);
	if (moves.length === 0) return null;
	if (moves[0].row === GOAL_ROW[aiPlayer]) return {
		type: "move",
		to: moves[0]
	};
	if (sim.wallsLeft[aiPlayer] > 0 && rng() < .18) {
		const viable = generateCandidateWalls(sim, aiPlayer, 5, false).filter((w) => w.impactScore > .5);
		if (viable.length > 0) {
			const picked = viable[Math.floor(rng() * viable.length)];
			if (validateWallPlacementInGrid(sim.grid, sim.positions, picked.row, picked.col, picked.orientation).valid) return {
				type: "wall",
				wall: {
					row: picked.row,
					col: picked.col,
					orientation: picked.orientation
				}
			};
		}
	}
	if (moves.length > 1 && rng() < .35 && repetitionPenalty(moves[1], recent) === 0) return {
		type: "move",
		to: moves[1]
	};
	return {
		type: "move",
		to: moves[0]
	};
}
function chooseMediumMove(state, aiPlayer, rng) {
	const opp = otherPlayer(aiPlayer);
	const sim = {
		grid: buildWallGrid(state.walls),
		positions: {
			blue: { ...state.positions.blue },
			red: { ...state.positions.red }
		},
		wallsLeft: { ...state.wallsLeft },
		turn: aiPlayer
	};
	const moves = getOrderedMoves(sim, aiPlayer, getRecentPositions(state, aiPlayer));
	if (moves.length === 0) return null;
	if (moves[0].row === GOAL_ROW[aiPlayer]) return {
		type: "move",
		to: moves[0]
	};
	const myDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[aiPlayer], GOAL_ROW[aiPlayer]);
	const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
	if (sim.wallsLeft[aiPlayer] > 0 && myDist !== -1 && oppDist !== -1) {
		const walls = generateCandidateWalls(sim, aiPlayer, 10, false);
		if (walls.length > 0) {
			const bestWall = walls[0];
			const idx = bestWall.row * 8 + bestWall.col;
			const arr = bestWall.orientation === "H" ? sim.grid.h : sim.grid.v;
			arr[idx] = 1;
			const newMyDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[aiPlayer], GOAL_ROW[aiPlayer]);
			const newOppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
			arr[idx] = 0;
			const netDelta = newOppDist - oppDist - (newMyDist - myDist);
			if ((netDelta >= 2 && (oppDist <= myDist + 1 || oppDist <= 4) || oppDist <= 2 && netDelta >= 1 || netDelta >= 1 && rng() < .25 && oppDist <= 6) && newMyDist !== -1 && newOppDist !== -1 && validateWallPlacementInGrid(sim.grid, sim.positions, bestWall.row, bestWall.col, bestWall.orientation).valid) return {
				type: "wall",
				wall: {
					row: bestWall.row,
					col: bestWall.col,
					orientation: bestWall.orientation
				}
			};
		}
	}
	return {
		type: "move",
		to: moves[0]
	};
}
function chooseSearchMove(state, aiPlayer, depth, maxRootWalls, maxInnerWalls, rng) {
	const sim = {
		grid: buildWallGrid(state.walls),
		positions: {
			blue: { ...state.positions.blue },
			red: { ...state.positions.red }
		},
		wallsLeft: { ...state.wallsLeft },
		turn: aiPlayer
	};
	const recent = getRecentPositions(state, aiPlayer);
	const moves = getOrderedMoves(sim, aiPlayer, recent);
	if (moves.length === 0) return null;
	if (moves[0].row === GOAL_ROW[aiPlayer]) return {
		type: "move",
		to: moves[0]
	};
	const rootWalls = sim.wallsLeft[aiPlayer] > 0 && maxRootWalls > 0 ? generateCandidateWalls(sim, aiPlayer, maxRootWalls, true) : [];
	let bestScore = -1e400;
	let bestAction = {
		type: "move",
		to: moves[0]
	};
	let alpha = -1e400;
	const beta = 1e400;
	const prevPos = sim.positions[aiPlayer];
	for (let i = 0; i < moves.length; i++) {
		sim.positions[aiPlayer] = moves[i];
		sim.turn = otherPlayer(aiPlayer);
		const val = alphabeta(sim, depth - 1, alpha, beta, false, aiPlayer, maxInnerWalls) - repetitionPenalty(moves[i], recent) + (rng() - .5) * .05;
		sim.turn = aiPlayer;
		sim.positions[aiPlayer] = prevPos;
		if (val > bestScore) {
			bestScore = val;
			bestAction = {
				type: "move",
				to: moves[i]
			};
		}
		if (bestScore > alpha) alpha = bestScore;
	}
	if (sim.wallsLeft[aiPlayer] > 0) for (let i = 0; i < rootWalls.length; i++) {
		const w = rootWalls[i];
		if (!validateWallPlacementInGrid(sim.grid, sim.positions, w.row, w.col, w.orientation).valid) continue;
		const idx = w.row * 8 + w.col;
		const arr = w.orientation === "H" ? sim.grid.h : sim.grid.v;
		arr[idx] = 1;
		sim.wallsLeft[aiPlayer]--;
		sim.turn = otherPlayer(aiPlayer);
		const val = alphabeta(sim, depth - 1, alpha, beta, false, aiPlayer, maxInnerWalls) + (rng() - .5) * .05;
		sim.turn = aiPlayer;
		sim.wallsLeft[aiPlayer]++;
		arr[idx] = 0;
		if (val > bestScore) {
			bestScore = val;
			bestAction = {
				type: "wall",
				wall: {
					row: w.row,
					col: w.col,
					orientation: w.orientation
				}
			};
		}
		if (bestScore > alpha) alpha = bestScore;
	}
	return bestAction;
}
/**
* Safe variant returning null instead of throwing when no legal moves exist.
*/
function chooseSafeAIMove(state, difficulty, rng = Math.random) {
	if (!isValidAIState(state)) return null;
	const aiPlayer = state.turn;
	const safeRng = typeof rng === "function" ? rng : Math.random;
	let chosen = null;
	switch (difficulty) {
		case "easy":
			chosen = chooseEasyMove(state, aiPlayer, safeRng);
			break;
		case "medium":
			chosen = chooseMediumMove(state, aiPlayer, safeRng);
			break;
		case "hard": {
			const bothEmpty = state.wallsLeft.blue <= 0 && state.wallsLeft.red <= 0;
			chosen = chooseSearchMove(state, aiPlayer, bothEmpty ? 4 : 2, state.wallsLeft[aiPlayer] > 0 ? 10 : 0, bothEmpty ? 0 : 5, safeRng);
			break;
		}
		case "expert": {
			const totalWallsLeft = Math.max(0, state.wallsLeft.blue) + Math.max(0, state.wallsLeft.red);
			chosen = chooseSearchMove(state, aiPlayer, totalWallsLeft === 0 ? 5 : totalWallsLeft <= 6 ? 4 : 3, state.wallsLeft[aiPlayer] > 0 ? 10 : 0, totalWallsLeft === 0 ? 0 : 4, safeRng);
			break;
		}
		default: return null;
	}
	if (chosen && chosen.type === "wall" && state.wallsLeft[aiPlayer] <= 0) chosen = null;
	if (chosen && isActionLegal(state, chosen, aiPlayer)) return chosen;
	const fallbackMoves = getOrderedMoves({
		grid: buildWallGrid(state.walls),
		positions: {
			blue: { ...state.positions.blue },
			red: { ...state.positions.red }
		},
		wallsLeft: { ...state.wallsLeft },
		turn: aiPlayer
	}, aiPlayer, getRecentPositions(state, aiPlayer));
	for (let i = 0; i < fallbackMoves.length; i++) {
		const candidate = {
			type: "move",
			to: fallbackMoves[i]
		};
		if (isActionLegal(state, candidate, aiPlayer)) return candidate;
	}
	return null;
}
// src/game/progression.ts
var PROFILE_STORAGE_KEY = "maze-master-profile-v2";
var AVATAR_OPTIONS = [
	{
		id: "crown",
		label: "Monarch",
		primary: "#d4a652",
		accent: "#3b82f6"
	},
	{
		id: "knight",
		label: "Sentinel",
		primary: "#60a5fa",
		accent: "#1e3a8a"
	},
	{
		id: "phoenix",
		label: "Phoenix",
		primary: "#f87171",
		accent: "#991b1b"
	},
	{
		id: "compass",
		label: "Navigator",
		primary: "#34d399",
		accent: "#065f46"
	},
	{
		id: "owl",
		label: "Tactician",
		primary: "#a78bfa",
		accent: "#4c1d95"
	},
	{
		id: "shield",
		label: "Guardian",
		primary: "#fbbf24",
		accent: "#78350f"
	},
	{
		id: "star",
		label: "Voyager",
		primary: "#38bdf8",
		accent: "#0c4a6e"
	},
	{
		id: "flame",
		label: "Blaze",
		primary: "#fb923c",
		accent: "#7c2d12"
	}
];
var ACHIEVEMENTS = [
	{
		id: "first_victory",
		title: "First Victory",
		description: "Win your first match in any mode.",
		xpBonus: 40,
		coinBonus: 25
	},
	{
		id: "maze_master",
		title: "Maze Master",
		description: "Win 5 total matches across your career.",
		xpBonus: 120,
		coinBonus: 80
	},
	{
		id: "wall_strategist",
		title: "Wall Strategist",
		description: "Place 20 walls total or 6+ walls in a victory.",
		xpBonus: 80,
		coinBonus: 50
	},
	{
		id: "ai_challenger",
		title: "AI Challenger",
		description: "Defeat the AI on Medium difficulty or higher.",
		xpBonus: 100,
		coinBonus: 65
	},
	{
		id: "winning_streak",
		title: "Winning Streak",
		description: "Win 3 consecutive matches.",
		xpBonus: 110,
		coinBonus: 75
	},
	{
		id: "expert_champion",
		title: "Expert Champion",
		description: "Defeat the Expert AI in battle.",
		xpBonus: 200,
		coinBonus: 150
	}
];
function createDefaultProfile() {
	return {
		name: "Challenger",
		avatarId: "crown",
		xp: 0,
		coins: 100,
		totalMatches: 0,
		wins: 0,
		losses: 0,
		currentStreak: 0,
		bestStreak: 0,
		wallsPlacedTotal: 0,
		unlockedAchievements: [],
		rewardedMatchIds: [],
		dailyCompleted: {},
		tournamentWins: 0
	};
}
var VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));
var VALID_AVATAR_IDS = new Set(AVATAR_OPTIONS.map((a) => a.id));
function toSafeNonNegInt(value, fallback) {
	if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
	return Math.max(0, Math.floor(value));
}
function sanitizePlayerName(raw, fallback = "Challenger") {
	if (typeof raw !== "string") return fallback;
	const trimmed = raw.trim().slice(0, 18);
	return trimmed.length > 0 ? trimmed : fallback;
}
function sanitizeProfile(raw) {
	const defaults = createDefaultProfile();
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaults;
	const parsed = raw;
	const totalMatches = toSafeNonNegInt(parsed.totalMatches, defaults.totalMatches);
	const wins = toSafeNonNegInt(parsed.wins, defaults.wins);
	const losses = toSafeNonNegInt(parsed.losses, defaults.losses);
	const currentStreak = toSafeNonNegInt(parsed.currentStreak, defaults.currentStreak);
	const bestStreak = Math.max(currentStreak, toSafeNonNegInt(parsed.bestStreak, defaults.bestStreak));
	const dailyCompleted = {};
	if (parsed.dailyCompleted && typeof parsed.dailyCompleted === "object" && !Array.isArray(parsed.dailyCompleted)) {
		for (const [k, v] of Object.entries(parsed.dailyCompleted)) if (Array.isArray(v)) {
			const ids = v.filter((item) => typeof item === "string" && item.length > 0);
			if (ids.length > 0) dailyCompleted[k] = Array.from(new Set(ids));
		}
	}
	return {
		name: sanitizePlayerName(parsed.name, defaults.name),
		avatarId: typeof parsed.avatarId === "string" && VALID_AVATAR_IDS.has(parsed.avatarId) ? parsed.avatarId : defaults.avatarId,
		xp: toSafeNonNegInt(parsed.xp, defaults.xp),
		coins: toSafeNonNegInt(parsed.coins, defaults.coins),
		totalMatches: Math.max(totalMatches, wins + losses),
		wins,
		losses,
		currentStreak,
		bestStreak,
		wallsPlacedTotal: toSafeNonNegInt(parsed.wallsPlacedTotal, defaults.wallsPlacedTotal),
		unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? Array.from(new Set(parsed.unlockedAchievements.filter((id) => typeof id === "string" && VALID_ACHIEVEMENT_IDS.has(id)))) : [],
		rewardedMatchIds: Array.isArray(parsed.rewardedMatchIds) ? parsed.rewardedMatchIds.filter((id) => typeof id === "string" && id.length > 0).slice(-200) : [],
		dailyCompleted,
		tournamentWins: toSafeNonNegInt(parsed.tournamentWins, defaults.tournamentWins)
	};
}
function loadProfile() {
	if (typeof localStorage === "undefined") return createDefaultProfile();
	try {
		const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
		if (!raw) return createDefaultProfile();
		return sanitizeProfile(JSON.parse(raw));
	} catch {
		return createDefaultProfile();
	}
}
function saveProfile(profile) {
	if (typeof localStorage === "undefined") return;
	try {
		localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
	} catch {}
}
/**
* Progressive level calculation: Level 1 = 0 XP, Level 2 = 150 XP, Level 3 = 350 XP, ...
*/
function getLevelInfo(xp) {
	let level = 1;
	let remaining = toSafeNonNegInt(xp, 0);
	let needed = 150;
	while (remaining >= needed) {
		remaining -= needed;
		level++;
		needed = 150 + (level - 1) * 75;
	}
	return {
		level,
		currentLevelXp: remaining,
		nextLevelXp: needed,
		progress: Math.min(1, remaining / needed)
	};
}
function getWinPercentage(profile) {
	const total = toSafeNonNegInt(profile.totalMatches, 0);
	const wins = toSafeNonNegInt(profile.wins, 0);
	if (total === 0) return 0;
	return Math.min(100, Math.round(wins / total * 100));
}
var AI_BONUS_MULT = {
	easy: 1,
	medium: 1.35,
	hard: 1.75,
	expert: 2.4
};
/**
* Awards XP, coins, updates win/loss stats, streaks, daily progress, and achievements.
* Strictly idempotent per matchId to prevent duplicate rewards across re-renders or reloads.
*/
function recordMatchOutcome(profile, input) {
	if (profile.rewardedMatchIds.includes(input.matchId)) {
		const lv = getLevelInfo(profile.xp);
		return {
			profile,
			reward: {
				matchId: input.matchId,
				xpEarned: 0,
				coinsEarned: 0,
				wonBonusXp: 0,
				wonBonusCoins: 0,
				leveledUp: false,
				newLevel: lv.level,
				newlyUnlockedAchievements: [],
				duplicatePrevented: true
			}
		};
	}
	const prevLevel = getLevelInfo(profile.xp).level;
	const didWin = input.winner === "blue";
	const mult = input.mode === "local" || input.mode === "tournament_local" ? 1 : AI_BONUS_MULT[input.aiDifficulty ?? "medium"];
	const baseXp = Math.round(25 * mult);
	const baseCoins = Math.round(15 * mult);
	let wonBonusXp = didWin ? Math.round(45 * mult) : 0;
	let wonBonusCoins = didWin ? Math.round(30 * mult) : 0;
	const nextDaily = { ...profile.dailyCompleted };
	if (didWin && input.dailyReward) {
		const list = nextDaily[input.dailyReward.dateKey] ? [...nextDaily[input.dailyReward.dateKey]] : [];
		if (!list.includes(input.dailyReward.challengeId)) {
			list.push(input.dailyReward.challengeId);
			nextDaily[input.dailyReward.dateKey] = list;
			wonBonusXp += input.dailyReward.xp;
			wonBonusCoins += input.dailyReward.coins;
		}
	}
	if (input.tournamentChampionBonus && didWin) {
		wonBonusXp += 100;
		wonBonusCoins += 75;
	}
	const totalMatches = profile.totalMatches + 1;
	const wins = profile.wins + (didWin ? 1 : 0);
	const losses = profile.losses + (didWin ? 0 : 1);
	const currentStreak = didWin ? profile.currentStreak + 1 : 0;
	const bestStreak = Math.max(profile.bestStreak, currentStreak);
	const wallsPlacedTotal = profile.wallsPlacedTotal + Math.max(0, input.wallsPlacedByBlue);
	const tournamentWins = profile.tournamentWins + (input.tournamentChampionBonus && didWin ? 1 : 0);
	const unlocked = new Set(profile.unlockedAchievements);
	const newlyUnlocked = [];
	let achXp = 0;
	let achCoins = 0;
	const tryUnlock = (id, condition) => {
		if (condition && !unlocked.has(id)) {
			unlocked.add(id);
			newlyUnlocked.push(id);
			const def = ACHIEVEMENTS.find((a) => a.id === id);
			if (def) {
				achXp += def.xpBonus;
				achCoins += def.coinBonus;
			}
		}
	};
	tryUnlock("first_victory", wins >= 1);
	tryUnlock("maze_master", wins >= 5);
	tryUnlock("wall_strategist", wallsPlacedTotal >= 20 || didWin && input.wallsPlacedByBlue >= 6);
	tryUnlock("ai_challenger", didWin && (input.mode === "ai" || input.mode === "daily" || input.mode === "tournament_ai") && input.aiDifficulty !== void 0 && input.aiDifficulty !== "easy");
	tryUnlock("winning_streak", bestStreak >= 3);
	tryUnlock("expert_champion", didWin && (input.mode === "ai" || input.mode === "daily" || input.mode === "tournament_ai") && input.aiDifficulty === "expert");
	const xpEarned = baseXp + wonBonusXp + achXp;
	const coinsEarned = baseCoins + wonBonusCoins + achCoins;
	const nextXp = profile.xp + xpEarned;
	const newLevel = getLevelInfo(nextXp).level;
	return {
		profile: {
			...profile,
			xp: nextXp,
			coins: profile.coins + coinsEarned,
			totalMatches,
			wins,
			losses,
			currentStreak,
			bestStreak,
			wallsPlacedTotal,
			unlockedAchievements: Array.from(unlocked),
			rewardedMatchIds: [...profile.rewardedMatchIds.slice(-199), input.matchId],
			dailyCompleted: nextDaily,
			tournamentWins
		},
		reward: {
			matchId: input.matchId,
			xpEarned,
			coinsEarned,
			wonBonusXp,
			wonBonusCoins,
			leveledUp: newLevel > prevLevel,
			newLevel,
			newlyUnlockedAchievements: newlyUnlocked,
			duplicatePrevented: false
		}
	};
}
// src/game/challenges.ts
function getTodayDateKey(date = /* @__PURE__ */ new Date()) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function hashDate(str) {
	let h = 0x811c9dc5;
	for (let i = 0; i < str.length; i++) {
		h ^= str.charCodeAt(i);
		h = Math.imul(h, 16777619) >>> 0;
	}
	return h;
}
function makeRng(seed) {
	let s = seed >>> 0;
	return () => {
		s = Math.imul(s, 1664525) + 0x3c6ef35f >>> 0;
		return s / 0xffffffff;
	};
}
var CHALLENGE_TEMPLATES = [
	{
		title: "Twin Gates",
		description: "Two central barriers split the arena. Choose your flank early.",
		blueStart: {
			row: 8,
			col: 4
		},
		redStart: {
			row: 0,
			col: 4
		},
		wallsLeft: {
			blue: 8,
			red: 8
		},
		walls: [
			{
				row: 3,
				col: 1,
				orientation: "H",
				owner: "red"
			},
			{
				row: 3,
				col: 5,
				orientation: "H",
				owner: "blue"
			},
			{
				row: 5,
				col: 3,
				orientation: "H",
				owner: "red"
			}
		]
	},
	{
		title: "Diagonal Duel",
		description: "Asymmetric corner starts with a central fortress channel.",
		blueStart: {
			row: 8,
			col: 1
		},
		redStart: {
			row: 0,
			col: 7
		},
		wallsLeft: {
			blue: 7,
			red: 7
		},
		walls: [
			{
				row: 2,
				col: 4,
				orientation: "V",
				owner: "red"
			},
			{
				row: 4,
				col: 3,
				orientation: "V",
				owner: "blue"
			},
			{
				row: 4,
				col: 5,
				orientation: "H",
				owner: "red"
			},
			{
				row: 6,
				col: 2,
				orientation: "H",
				owner: "blue"
			}
		]
	},
	{
		title: "The Citadel",
		description: "Tight mid-board corridors where every single wall changes tempo.",
		blueStart: {
			row: 7,
			col: 4
		},
		redStart: {
			row: 1,
			col: 4
		},
		wallsLeft: {
			blue: 6,
			red: 6
		},
		walls: [
			{
				row: 2,
				col: 2,
				orientation: "H",
				owner: "red"
			},
			{
				row: 2,
				col: 5,
				orientation: "H",
				owner: "red"
			},
			{
				row: 5,
				col: 2,
				orientation: "H",
				owner: "blue"
			},
			{
				row: 5,
				col: 5,
				orientation: "H",
				owner: "blue"
			},
			{
				row: 3,
				col: 3,
				orientation: "V",
				owner: "red"
			},
			{
				row: 4,
				col: 4,
				orientation: "V",
				owner: "blue"
			}
		]
	},
	{
		title: "Spiral Run",
		description: "Offset openings reward clever path reading and fast jumps.",
		blueStart: {
			row: 8,
			col: 7
		},
		redStart: {
			row: 0,
			col: 1
		},
		wallsLeft: {
			blue: 8,
			red: 8
		},
		walls: [
			{
				row: 2,
				col: 1,
				orientation: "H",
				owner: "red"
			},
			{
				row: 3,
				col: 4,
				orientation: "V",
				owner: "blue"
			},
			{
				row: 5,
				col: 6,
				orientation: "H",
				owner: "blue"
			},
			{
				row: 5,
				col: 2,
				orientation: "V",
				owner: "red"
			}
		]
	},
	{
		title: "Narrow Bridge",
		description: "One vertical corridor dominates the center. Outmaneuver fast.",
		blueStart: {
			row: 7,
			col: 2
		},
		redStart: {
			row: 1,
			col: 6
		},
		wallsLeft: {
			blue: 7,
			red: 7
		},
		walls: [
			{
				row: 3,
				col: 0,
				orientation: "H",
				owner: "red"
			},
			{
				row: 3,
				col: 2,
				orientation: "H",
				owner: "blue"
			},
			{
				row: 4,
				col: 5,
				orientation: "H",
				owner: "red"
			},
			{
				row: 4,
				col: 7,
				orientation: "H",
				owner: "blue"
			}
		]
	},
	{
		title: "Endgame Sprint",
		description: "Limited walls left — race to the edge with sharp timing.",
		blueStart: {
			row: 6,
			col: 4
		},
		redStart: {
			row: 2,
			col: 4
		},
		wallsLeft: {
			blue: 4,
			red: 4
		},
		walls: [
			{
				row: 2,
				col: 3,
				orientation: "H",
				owner: "red"
			},
			{
				row: 5,
				col: 4,
				orientation: "H",
				owner: "blue"
			},
			{
				row: 3,
				col: 1,
				orientation: "V",
				owner: "blue"
			},
			{
				row: 4,
				col: 6,
				orientation: "V",
				owner: "red"
			}
		]
	}
];
function buildVerifiedSetup(template) {
	const placed = [];
	const positions = {
		blue: { ...template.blueStart },
		red: { ...template.redStart }
	};
	for (let i = 0; i < template.walls.length; i++) {
		const candidate = template.walls[i];
		if (validateWallPlacementInGrid(buildWallGrid(placed), positions, candidate.row, candidate.col, candidate.orientation).valid) placed.push({
			row: candidate.row,
			col: candidate.col,
			orientation: candidate.orientation,
			owner: candidate.owner,
			placedAtTurn: 0
		});
	}
	const finalGrid = buildWallGrid(placed);
	const bDist = getShortestPathDistanceInGrid(finalGrid, positions.blue, GOAL_ROW.blue);
	const rDist = getShortestPathDistanceInGrid(finalGrid, positions.red, GOAL_ROW.red);
	if (bDist === -1 || rDist === -1) return {
		positions,
		wallsLeft: { ...template.wallsLeft },
		walls: [],
		turn: "blue"
	};
	return {
		positions,
		wallsLeft: { ...template.wallsLeft },
		walls: placed,
		turn: "blue"
	};
}
/**
* Deterministically generates 3 daily maze challenges for a given YYYY-MM-DD key.
*/
function getDailyChallenges(dateKey = getTodayDateKey()) {
	const rng = makeRng(hashDate(dateKey));
	const indices = CHALLENGE_TEMPLATES.map((_, i) => i);
	for (let i = indices.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[indices[i], indices[j]] = [indices[j], indices[i]];
	}
	return [
		{
			diff: "easy",
			xp: 60,
			coins: 40
		},
		{
			diff: "medium",
			xp: 100,
			coins: 70
		},
		{
			diff: "hard",
			xp: 160,
			coins: 110
		}
	].map((tier, slotIndex) => {
		const tpl = CHALLENGE_TEMPLATES[indices[slotIndex]];
		return {
			id: `${dateKey}-${slotIndex}`,
			dateKey,
			slotIndex,
			title: tpl.title,
			description: tpl.description,
			difficulty: tier.diff,
			xpReward: tier.xp,
			coinReward: tier.coins,
			setup: buildVerifiedSetup(tpl)
		};
	});
}
function createGameStateFromSetup(setup, now = Date.now()) {
	return {
		positions: {
			blue: { ...setup.positions.blue },
			red: { ...setup.positions.red }
		},
		wallsLeft: { ...setup.wallsLeft },
		walls: setup.walls.map((w) => ({ ...w })),
		turn: setup.turn ?? "blue",
		turnCount: 0,
		winner: null,
		lastAction: null,
		history: [],
		startedAt: now,
		endedAt: null
	};
}
// src/game/tournament.ts
function createLocalTournament(totalRounds = 3, now = Date.now()) {
	return {
		id: `t-local-${now}`,
		type: "local",
		totalRounds,
		currentRound: 1,
		scores: {
			blue: 0,
			red: 0
		},
		aiSchedule: [],
		results: [],
		champion: null,
		startedAt: now
	};
}
function createAITournament(totalRounds = 3, now = Date.now()) {
	const aiSchedule = totalRounds === 4 ? [
		"easy",
		"medium",
		"hard",
		"expert"
	] : [
		"easy",
		"medium",
		"hard"
	];
	return {
		id: `t-ai-${now}`,
		type: "ai",
		totalRounds,
		currentRound: 1,
		scores: {
			blue: 0,
			red: 0
		},
		aiSchedule,
		results: [],
		champion: null,
		startedAt: now
	};
}
function getTournamentRoundDifficulty(t) {
	if (t.type !== "ai") return void 0;
	return t.aiSchedule[Math.min(t.currentRound - 1, t.aiSchedule.length - 1)];
}
function recordTournamentRound(t, winner, moves) {
	if (t.champion !== null) return t;
	const scores = {
		blue: t.scores.blue + (winner === "blue" ? 1 : 0),
		red: t.scores.red + (winner === "red" ? 1 : 0)
	};
	const diff = getTournamentRoundDifficulty(t);
	const label = t.type === "ai" && diff ? `Round ${t.currentRound} vs ${diff.charAt(0).toUpperCase() + diff.slice(1)} AI` : `Round ${t.currentRound}`;
	const results = [...t.results, {
		roundNumber: t.currentRound,
		label,
		winner,
		moves,
		aiDifficulty: diff
	}];
	let champion = null;
	if (t.type === "local") {
		const needed = Math.floor(t.totalRounds / 2) + 1;
		if (scores.blue >= needed) champion = "blue";
		else if (scores.red >= needed) champion = "red";
	} else if (t.currentRound >= t.totalRounds) champion = scores.blue >= scores.red ? "blue" : "red";
	return {
		...t,
		scores,
		results,
		currentRound: champion ? t.currentRound : t.currentRound + 1,
		champion
	};
}
var TOURNAMENT_STORAGE_KEY = "maze-master-tournament-v2";
var VALID_DIFFS$1 = /* @__PURE__ */ new Set([
	"easy",
	"medium",
	"hard",
	"expert"
]);
function isValidPlayer$1(v) {
	return v === "blue" || v === "red";
}
function validateTournamentState(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
	const t = raw;
	if (typeof t.id !== "string" || t.id.length === 0) return null;
	if (t.type !== "local" && t.type !== "ai") return null;
	if (typeof t.totalRounds !== "number" || !Number.isInteger(t.totalRounds) || t.totalRounds < 1 || t.totalRounds > 9) return null;
	if (typeof t.currentRound !== "number" || !Number.isInteger(t.currentRound) || t.currentRound < 1 || t.currentRound > t.totalRounds) return null;
	if (!t.scores || typeof t.scores.blue !== "number" || !Number.isInteger(t.scores.blue) || t.scores.blue < 0 || typeof t.scores.red !== "number" || !Number.isInteger(t.scores.red) || t.scores.red < 0) return null;
	if (!Array.isArray(t.aiSchedule)) return null;
	if (t.type === "ai" && (t.aiSchedule.length === 0 || !t.aiSchedule.every((d) => VALID_DIFFS$1.has(d)))) return null;
	if (!Array.isArray(t.results)) return null;
	for (const r of t.results) if (!r || typeof r !== "object" || typeof r.roundNumber !== "number" || !Number.isInteger(r.roundNumber) || r.roundNumber < 1 || typeof r.label !== "string" || !isValidPlayer$1(r.winner) || typeof r.moves !== "number" || !Number.isFinite(r.moves) || r.moves < 0 || r.aiDifficulty !== void 0 && !VALID_DIFFS$1.has(r.aiDifficulty)) return null;
	if (t.champion !== null && !isValidPlayer$1(t.champion)) return null;
	if (typeof t.startedAt !== "number" || !Number.isFinite(t.startedAt)) return null;
	if (t.champion !== null) return null;
	return {
		id: t.id,
		type: t.type,
		totalRounds: t.totalRounds,
		currentRound: t.currentRound,
		scores: {
			blue: t.scores.blue,
			red: t.scores.red
		},
		aiSchedule: t.type === "ai" ? [...t.aiSchedule] : [],
		results: t.results.map((r) => ({ ...r })),
		champion: null,
		startedAt: t.startedAt
	};
}
function loadTournament() {
	if (typeof localStorage === "undefined") return null;
	try {
		const raw = localStorage.getItem(TOURNAMENT_STORAGE_KEY);
		if (!raw) return null;
		return validateTournamentState(JSON.parse(raw));
	} catch {
		return null;
	}
}
function saveTournament(t) {
	if (typeof localStorage === "undefined") return;
	try {
		if (!t || t.champion !== null) localStorage.removeItem(TOURNAMENT_STORAGE_KEY);
		else localStorage.setItem(TOURNAMENT_STORAGE_KEY, JSON.stringify(t));
	} catch {}
}
function clearSavedTournament() {
	if (typeof localStorage === "undefined") return;
	try {
		localStorage.removeItem(TOURNAMENT_STORAGE_KEY);
	} catch {}
}
// src/game/replay.ts
var REPLAYS_STORAGE_KEY = "maze-master-replays-v2";
var MAX_SAVED_REPLAYS = 12;
function createDefaultInitialSetup() {
	return {
		positions: {
			blue: { ...START_POS.blue },
			red: { ...START_POS.red }
		},
		wallsLeft: {
			blue: 10,
			red: 10
		},
		walls: [],
		turn: "blue"
	};
}
function buildReplayFromGameState(id, state, mode, initialSetup, aiDifficulty, customLabel, now = Date.now()) {
	return {
		id,
		createdAt: now,
		mode,
		label: customLabel ?? (mode === "local" ? "Local 2 Player" : mode === "ai" ? `vs ${aiDifficulty ? aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1) : ""} AI` : mode === "daily" ? "Daily Challenge" : mode === "tournament_local" ? "Local Tournament" : "AI Tournament"),
		aiDifficulty,
		winner: state.winner ?? "blue",
		turnCount: state.history.length,
		initialSetup: {
			positions: {
				blue: { ...initialSetup.positions.blue },
				red: { ...initialSetup.positions.red }
			},
			wallsLeft: { ...initialSetup.wallsLeft },
			walls: initialSetup.walls.map((w) => ({ ...w })),
			turn: initialSetup.turn ?? "blue"
		},
		moves: state.history.map((h) => ({
			player: h.player,
			action: h.action.type === "move" ? {
				type: "move",
				to: { ...h.action.to }
			} : {
				type: "wall",
				wall: { ...h.action.wall }
			}
		}))
	};
}
/**
* Reconstructs exact GameState at step index (0 = initial board, moves.length = final board).
*/
function getReplayStateAtStep(replay, stepIndex) {
	let state = createGameStateFromSetup(replay.initialSetup, replay.createdAt);
	const clamped = Math.max(0, Math.min(stepIndex, replay.moves.length));
	for (let i = 0; i < clamped; i++) {
		const res = applyAction(state, replay.moves[i].action, replay.createdAt + (i + 1) * 1e3);
		if (res.ok) state = res.nextState;
		else break;
	}
	return state;
}
var VALID_MODES = /* @__PURE__ */ new Set([
	"local",
	"ai",
	"daily",
	"tournament_local",
	"tournament_ai"
]);
var VALID_DIFFS = /* @__PURE__ */ new Set([
	"easy",
	"medium",
	"hard",
	"expert"
]);
function isValidPlayer(v) {
	return v === "blue" || v === "red";
}
function isValidIntInRange(v, min, max) {
	return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}
function isValidCoord(v) {
	if (!v || typeof v !== "object") return false;
	const c = v;
	return isValidIntInRange(c.row, 0, 8) && isValidIntInRange(c.col, 0, 8);
}
function isValidWallObj(v) {
	if (!v || typeof v !== "object") return false;
	const w = v;
	return isValidIntInRange(w.row, 0, 7) && isValidIntInRange(w.col, 0, 7) && (w.orientation === "H" || w.orientation === "V");
}
function isValidReplay(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
	const r = raw;
	if (typeof r.id !== "string" || r.id.length === 0) return false;
	if (typeof r.createdAt !== "number" || !Number.isFinite(r.createdAt)) return false;
	if (typeof r.mode !== "string" || !VALID_MODES.has(r.mode)) return false;
	if (typeof r.label !== "string") return false;
	if (!isValidPlayer(r.winner)) return false;
	if (r.aiDifficulty !== void 0 && !VALID_DIFFS.has(r.aiDifficulty)) return false;
	if (!r.initialSetup || typeof r.initialSetup !== "object") return false;
	const setup = r.initialSetup;
	if (!setup.positions || !isValidCoord(setup.positions.blue) || !isValidCoord(setup.positions.red)) return false;
	if (!setup.wallsLeft || !isValidIntInRange(setup.wallsLeft.blue, 0, 10) || !isValidIntInRange(setup.wallsLeft.red, 0, 10)) return false;
	if (!Array.isArray(setup.walls)) return false;
	for (const w of setup.walls) if (!isValidWallObj(w) || !isValidPlayer(w.owner)) return false;
	if (setup.turn !== void 0 && !isValidPlayer(setup.turn)) return false;
	if (!Array.isArray(r.moves)) return false;
	for (const m of r.moves) {
		if (!m || typeof m !== "object" || !isValidPlayer(m.player) || !m.action || typeof m.action !== "object") return false;
		if (m.action.type === "move") {
			if (!isValidCoord(m.action.to)) return false;
		} else if (m.action.type === "wall") {
			if (!isValidWallObj(m.action.wall)) return false;
		} else return false;
	}
	return true;
}
function sanitizeReplays(raw) {
	if (!Array.isArray(raw)) return [];
	const valid = [];
	for (const item of raw) {
		if (isValidReplay(item)) valid.push({
			...item,
			turnCount: typeof item.turnCount === "number" && Number.isFinite(item.turnCount) && item.turnCount >= 0 ? Math.floor(item.turnCount) : item.moves.length
		});
		if (valid.length >= MAX_SAVED_REPLAYS) break;
	}
	return valid;
}
function loadReplays() {
	if (typeof localStorage === "undefined") return [];
	try {
		const raw = localStorage.getItem(REPLAYS_STORAGE_KEY);
		if (!raw) return [];
		return sanitizeReplays(JSON.parse(raw));
	} catch {
		return [];
	}
}
function saveReplays(replays) {
	if (typeof localStorage === "undefined") return;
	try {
		localStorage.setItem(REPLAYS_STORAGE_KEY, JSON.stringify(replays.slice(0, MAX_SAVED_REPLAYS)));
	} catch {}
}
function prependReplay(existing, replay) {
	return [replay, ...existing.filter((r) => r.id !== replay.id)].slice(0, MAX_SAVED_REPLAYS);
}
// src/game/hint.ts
/**
* Computes a legal strategic suggestion and resulting shortest route for the active player.
* Pure & read-only: NEVER mutates gameState or executes a move automatically.
*/
function computeSmartHint(state) {
	if (!state || typeof state !== "object") return null;
	if (state.winner !== null) return null;
	if (state.turn !== "blue" && state.turn !== "red") return null;
	if (!state.positions || !state.positions.blue || !state.positions.red) return null;
	if (!Array.isArray(state.walls) || !state.wallsLeft) return null;
	const active = state.turn;
	const opp = otherPlayer(active);
	let suggested = null;
	try {
		suggested = chooseSafeAIMove(state, "hard");
	} catch {
		return null;
	}
	if (!suggested) return null;
	const res = applyAction(state, suggested);
	if (!res.ok) return null;
	const nextState = res.nextState;
	const myBefore = getShortestPathDistance(state.walls, state.positions[active], active);
	const oppBefore = getShortestPathDistance(state.walls, state.positions[opp], opp);
	const myAfter = getShortestPathDistance(nextState.walls, nextState.positions[active], active);
	const oppAfter = getShortestPathDistance(nextState.walls, nextState.positions[opp], opp);
	const route = getShortestPath(nextState.walls, nextState.positions[active], active);
	let reason;
	if (suggested.type === "move") {
		const r = suggested.to.row + 1;
		const c = suggested.to.col + 1;
		const dist = Math.abs(suggested.to.row - state.positions[active].row) + Math.abs(suggested.to.col - state.positions[active].col);
		if (nextState.winner === active) reason = `Move to (${r}, ${c}) to win immediately!`;
		else if (dist === 2) reason = `Jump to (${r}, ${c}) — leaps ahead to ${myAfter} steps from goal.`;
		else if (myAfter < myBefore) reason = `Move to (${r}, ${c}) — shortens your route to ${myAfter} steps.`;
		else reason = `Move to (${r}, ${c}) for a safer flanking line (${myAfter} steps).`;
	} else {
		const dir = suggested.wall.orientation === "H" ? "horizontal" : "vertical";
		const r = suggested.wall.row + 1;
		const c = suggested.wall.col + 1;
		const delay = oppAfter - oppBefore;
		if (delay > 0) reason = `Place a ${dir} wall at slot (${r}, ${c}) — adds +${delay} ${delay === 1 ? "step" : "steps"} to opponent’s path.`;
		else reason = `Place a ${dir} wall at slot (${r}, ${c}) to defend your route.`;
	}
	return {
		action: suggested,
		path: route,
		reason
	};
}
var CELL_PITCH = 1.16;
var GRID_SPAN = 10.28;
var HALF_GRID = GRID_SPAN / 2;
var GROOVE_FLOOR_Y = -.075;
var FRAME_MARGIN = .88;
var FRAME_OUTER_SPAN = GRID_SPAN + FRAME_MARGIN * 2;
var RACK_EXTENSION_Z = .92;
var WALL_LENGTH = 2.16;
var WALL_THICKNESS = .125;
var WALL_HEIGHT = .56;
/**
* Converts a board cell (row 0..8, col 0..8) to world XZ center.
* Row 0 (Red start / Blue goal) is at -Z (far side).
* Row 8 (Blue start / Red goal) is at +Z (near side).
*/
function cellToWorld(row, col) {
	const offset = 4;
	return [(col - offset) * CELL_PITCH, (row - offset) * CELL_PITCH];
}
/**
* Converts a wall anchor (row 0..7, col 0..7) to the world XZ intersection center.
*/
function wallAnchorToWorld(row, col) {
	const offset = 4;
	return [(col - offset + .5) * CELL_PITCH, (row - offset + .5) * CELL_PITCH];
}
/**
* Finds the nearest valid wall anchor (0..7, 0..7) from a world XZ hit point on the board.
*/
function worldToWallAnchor(x, z) {
	const offset = 4;
	const col = Math.round(x / CELL_PITCH + offset - .5);
	const row = Math.round(z / CELL_PITCH + offset - .5);
	return {
		row: Math.max(0, Math.min(7, row)),
		col: Math.max(0, Math.min(7, col))
	};
}
function wallRotationY(orientation) {
	return orientation === "H" ? 0 : Math.PI / 2;
}
/**
* World position of spare wall slot in the recessed tray along the player's home edge.
*/
function reserveWallSlotPosition(player, index) {
	return [
		(index - 4.5) * .92,
		.24,
		player === "blue" ? HALF_GRID + FRAME_MARGIN + RACK_EXTENSION_Z * .42 : -(HALF_GRID + FRAME_MARGIN + RACK_EXTENSION_Z * .42)
	];
}
// src/three/textures.ts
function createSeededRandom(seed) {
	let s = seed >>> 0;
	return () => {
		s = s * 1664525 + 0x3c6ef35f >>> 0;
		return s / 0xffffffff;
	};
}
function makeWalnutTexture(seed, isBump) {
	const size = 512;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	const rand = createSeededRandom(seed);
	if (isBump) ctx.fillStyle = "#808080";
	else ctx.fillStyle = "#4a2f1d";
	ctx.fillRect(0, 0, size, size);
	for (let i = 0; i < 240; i++) {
		const yBase = rand() * size;
		const amp = 3 + rand() * 9;
		const freq = .008 + rand() * .015;
		const phase = rand() * Math.PI * 2;
		const lineW = 1 + rand() * 4.5;
		if (isBump) {
			const lum = Math.floor(95 + rand() * 75);
			ctx.strokeStyle = `rgba(${lum},${lum},${lum},0.35)`;
		} else ctx.strokeStyle = rand() > .45 ? `rgba(38, 22, 13, ${.18 + rand() * .25})` : `rgba(116, 76, 47, ${.14 + rand() * .22})`;
		ctx.lineWidth = lineW;
		ctx.beginPath();
		for (let x = 0; x <= size; x += 16) {
			const y = yBase + Math.sin(x * freq + phase) * amp;
			if (x === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.stroke();
	}
	for (let i = 0; i < 900; i++) {
		const x = rand() * size;
		const y = rand() * size;
		const len = 4 + rand() * 14;
		ctx.fillStyle = isBump ? "rgba(40,40,40,0.2)" : "rgba(25,14,8,0.18)";
		ctx.fillRect(x, y, len, 1);
	}
	const tex = new CanvasTexture(canvas);
	tex.wrapS = RepeatWrapping;
	tex.wrapT = RepeatWrapping;
	tex.repeat.set(2, 2);
	if (!isBump) tex.colorSpace = SRGBColorSpace;
	return tex;
}
function makeStoneTileTexture(baseHex, veinDark, veinLight, seed, isBump) {
	const size = 256;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	const rand = createSeededRandom(seed);
	ctx.fillStyle = isBump ? "#888888" : baseHex;
	ctx.fillRect(0, 0, size, size);
	for (let i = 0; i < 420; i++) {
		const x = rand() * size;
		const y = rand() * size;
		const r = 4 + rand() * 22;
		ctx.fillStyle = i % 2 === 0 ? isBump ? "rgba(165,165,165,0.06)" : veinLight : isBump ? "rgba(95,95,95,0.06)" : veinDark;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
	}
	for (let i = 0; i < 10; i++) {
		ctx.strokeStyle = isBump ? "rgba(60,60,60,0.12)" : veinDark;
		ctx.lineWidth = .8 + rand() * 1.4;
		ctx.beginPath();
		let x = rand() * size;
		let y = 0;
		ctx.moveTo(x, y);
		while (y < size) {
			x += (rand() - .5) * 28;
			y += 14 + rand() * 18;
			ctx.lineTo(x, y);
		}
		ctx.stroke();
	}
	const tex = new CanvasTexture(canvas);
	tex.wrapS = RepeatWrapping;
	tex.wrapT = RepeatWrapping;
	if (!isBump) tex.colorSpace = SRGBColorSpace;
	return tex;
}
function makeBrushedObsidianTexture(seed) {
	const size = 512;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	const rand = createSeededRandom(seed);
	ctx.fillStyle = "#1b1f27";
	ctx.fillRect(0, 0, size, size);
	for (let i = 0; i < 650; i++) {
		const y = rand() * size;
		ctx.fillStyle = rand() > .5 ? `rgba(110, 128, 152, ${.03 + rand() * .05})` : `rgba(8, 10, 14, ${.06 + rand() * .08})`;
		ctx.fillRect(0, y, size, 1 + rand() * 1.5);
	}
	const tex = new CanvasTexture(canvas);
	tex.wrapS = RepeatWrapping;
	tex.wrapT = RepeatWrapping;
	tex.repeat.set(2, 2);
	tex.colorSpace = SRGBColorSpace;
	return tex;
}
function makeRadialShadowTexture() {
	const size = 128;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	const grad = ctx.createRadialGradient(size / 2, size / 2, size * .08, size / 2, size / 2, size * .5);
	grad.addColorStop(0, "rgba(0, 0, 0, 0.58)");
	grad.addColorStop(.55, "rgba(0, 0, 0, 0.24)");
	grad.addColorStop(1, "rgba(0, 0, 0, 0)");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, size, size);
	return new CanvasTexture(canvas);
}
function makeThemedFrameTexture(baseHex, streakA, streakB, specks, seed, isEmber = false) {
	const size = 256;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	const rand = createSeededRandom(seed);
	ctx.fillStyle = baseHex;
	ctx.fillRect(0, 0, size, size);
	for (let i = 0; i < 65; i++) {
		const yBase = rand() * size;
		ctx.strokeStyle = i % 2 === 0 ? streakA : streakB;
		ctx.lineWidth = isEmber ? 1.2 + rand() * 2.5 : 1.5 + rand() * 5;
		ctx.beginPath();
		for (let x = 0; x <= size; x += 16) {
			const y = yBase + Math.sin(x * .03 + i) * (isEmber ? 12 : 6);
			if (x === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.stroke();
	}
	if (specks) for (let i = 0; i < 160; i++) {
		ctx.fillStyle = specks;
		const r = .6 + rand() * 1.4;
		ctx.beginPath();
		ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
		ctx.fill();
	}
	const tex = new CanvasTexture(canvas);
	tex.wrapS = RepeatWrapping;
	tex.wrapT = RepeatWrapping;
	tex.repeat.set(2, 2);
	tex.colorSpace = SRGBColorSpace;
	return tex;
}
function createProceduralTexturePack(maxAnisotropy) {
	const walnutMap = makeWalnutTexture(101, false);
	const walnutBump = makeWalnutTexture(101, true);
	const tileLightMap = makeStoneTileTexture("#e4d8c5", "rgba(160, 138, 110, 0.07)", "rgba(255, 250, 240, 0.08)", 202, false);
	const tileDarkMap = makeStoneTileTexture("#cbbba3", "rgba(128, 108, 84, 0.08)", "rgba(248, 236, 218, 0.07)", 303, false);
	const tileBump = makeStoneTileTexture("#808080", "rgba(60, 60, 60, 0.08)", "rgba(180, 180, 180, 0.08)", 404, true);
	const obsidianMap = makeBrushedObsidianTexture(505);
	const obsidianTileMap = makeStoneTileTexture("#28303c", "rgba(14, 18, 26, 0.14)", "rgba(96, 116, 146, 0.07)", 606, false);
	const themedTileMap = makeStoneTileTexture("#f2f2f2", "rgba(180, 180, 180, 0.10)", "rgba(255, 255, 255, 0.14)", 607, false);
	const jungleFrameMap = makeThemedFrameTexture("#233726", "rgba(64, 108, 62, 0.25)", "rgba(18, 30, 19, 0.32)", "rgba(134, 189, 104, 0.14)", 707);
	const iceFrameMap = makeThemedFrameTexture("#1f3a52", "rgba(125, 211, 252, 0.20)", "rgba(224, 242, 254, 0.14)", "rgba(255, 255, 255, 0.26)", 808);
	const lavaFrameMap = makeThemedFrameTexture("#231615", "rgba(234, 88, 12, 0.32)", "rgba(153, 27, 27, 0.24)", "rgba(251, 146, 60, 0.22)", 909, true);
	const galaxyFrameMap = makeThemedFrameTexture("#15142d", "rgba(99, 102, 241, 0.20)", "rgba(168, 85, 247, 0.16)", "rgba(248, 250, 252, 0.45)", 1010);
	const shadowDiscMap = makeRadialShadowTexture();
	const all = [
		walnutMap,
		walnutBump,
		tileLightMap,
		tileDarkMap,
		tileBump,
		obsidianMap,
		obsidianTileMap,
		themedTileMap,
		jungleFrameMap,
		iceFrameMap,
		lavaFrameMap,
		galaxyFrameMap,
		shadowDiscMap
	];
	for (const t of all) {
		t.anisotropy = maxAnisotropy;
		t.needsUpdate = true;
	}
	return {
		walnutMap,
		walnutBump,
		tileLightMap,
		tileDarkMap,
		tileBump,
		obsidianMap,
		obsidianTileMap,
		themedTileMap,
		jungleFrameMap,
		iceFrameMap,
		lavaFrameMap,
		galaxyFrameMap,
		shadowDiscMap,
		dispose: () => {
			for (const t of all) t.dispose();
		}
	};
}
// src/three/softwareGl.ts
/**
* Detects software WebGL rasterizers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
* Used strictly to scale rendering cost (pixel ratio, shadows, antialiasing, frame pacing)
* without ever altering scene content, geometry, or layout.
*/
var cached = null;
function detectSoftwareWebGL() {
	if (cached !== null) return cached;
	if (typeof document === "undefined") return false;
	try {
		const canvas = document.createElement("canvas");
		const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
		if (!gl) {
			cached = true;
			return true;
		}
		const ext = gl.getExtension("WEBGL_debug_renderer_info");
		const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
		const gpu = String(gl.getParameter(param) || "");
		gl.getExtension("WEBGL_lose_context")?.loseContext();
		cached = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
		return cached;
	} catch {
		cached = true;
		return true;
	}
}
var cachedLowPower = null;
/**
* Heuristic detector for budget/low-memory mobile devices so the renderer can gently
* cap pixel ratio (1.5x) and shadow map resolution (512x512) without degrading desktop
* or flagship visuals or altering gameplay/layout.
*/
function detectLowPowerDevice() {
	if (cachedLowPower !== null) return cachedLowPower;
	if (typeof navigator === "undefined") return false;
	try {
		const ua = navigator.userAgent || "";
		const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
		const cores = navigator.hardwareConcurrency ?? 8;
		const mem = navigator.deviceMemory ?? 8;
		cachedLowPower = isMobile && (cores <= 4 || mem <= 4);
		return cachedLowPower;
	} catch {
		cachedLowPower = false;
		return false;
	}
}
var CAMERA_ZOOM_STEP_RATIO = .82;
function clampCameraDistance(distance) {
	if (!Number.isFinite(distance) || distance <= 0) return 54;
	return Math.max(9, Math.min(54, distance));
}
function distanceBetween(a, b) {
	const dx = a.x - b.x;
	const dy = a.y - b.y;
	const dz = a.z - b.z;
	return Math.hypot(dx, dy, dz);
}
/**
* Computes the next target camera distance for a discrete zoom step (+1 = zoom in, -1 = zoom out).
* Returns the exact current distance unchanged when locked.
*/
function computeZoomTargetDistance(currentDistance, direction, locked) {
	const safeCurrent = clampCameraDistance(currentDistance);
	if (locked) return safeCurrent;
	return clampCameraDistance(direction === "in" ? safeCurrent * CAMERA_ZOOM_STEP_RATIO : safeCurrent / CAMERA_ZOOM_STEP_RATIO);
}
/**
* Computes a world position along the same camera->target ray at `nextDistance`.
* Preserves viewing angle (azimuth & elevation) exactly.
*/
function computePositionAtDistance(position, target, nextDistance) {
	const safeDist = clampCameraDistance(nextDistance);
	const dx = position.x - target.x;
	const dy = position.y - target.y;
	const dz = position.z - target.z;
	const currentDist = Math.hypot(dx, dy, dz);
	if (!Number.isFinite(currentDist) || currentDist < 1e-5) return {
		x: target.x,
		y: target.y + safeDist * .8,
		z: target.z + safeDist * .6
	};
	const scale = safeDist / currentDist;
	return {
		x: target.x + dx * scale,
		y: target.y + dy * scale,
		z: target.z + dz * scale
	};
}
/**
* Advances a smooth exponential zoom interpolation by `dt` seconds without overshooting.
*/
function stepSmoothDistance(currentDistance, goalDistance, dt, speed = 10) {
	const clampedGoal = clampCameraDistance(goalDistance);
	const safeDt = Math.max(0, Math.min(dt, .05));
	if (Math.abs(clampedGoal - currentDistance) <= .02) return {
		distance: clampedGoal,
		settled: true
	};
	const alpha = 1 - Math.exp(-speed * safeDt);
	const next = currentDistance + (clampedGoal - currentDistance) * alpha;
	if (Math.abs(clampedGoal - next) <= .02) return {
		distance: clampedGoal,
		settled: true
	};
	return {
		distance: clampCameraDistance(next),
		settled: false
	};
}
function createCameraSnapshot(position, target) {
	return {
		position: {
			x: position.x,
			y: position.y,
			z: position.z
		},
		target: {
			x: target.x,
			y: target.y,
			z: target.z
		},
		distance: distanceBetween(position, target)
	};
}
/**
* Determines whether a change in props/viewport should trigger an automatic camera transition.
* Strictly returns false while locked, and never triggers a jump simply from unlocking.
*/
function shouldTriggerAutoTransition(prev, next, locked) {
	if (locked) return false;
	if (prev.cameraResetNonce !== next.cameraResetNonce) return true;
	if (prev.cameraPreset !== next.cameraPreset) return true;
	if (prev.isShowcaseMode !== next.isShowcaseMode) return true;
	if (prev.width !== next.width || prev.height !== next.height) return true;
	if (prev.activeTurn !== next.activeTurn && next.cameraPreset === "player" && !next.isShowcaseMode) return true;
	return false;
}
/**
* Computes symmetric look-at target Z so Follow Turn mirrors framing cleanly between Blue (+Z) and Red (-Z).
*/
function computeFollowTargetZ(aspect, cameraPreset, activeTurn) {
	const baseZ = aspect < .75 ? .15 : .52;
	return cameraPreset === "player" && activeTurn === "red" ? -baseZ : baseZ;
}
// src/components/GameBoard3D.tsx
var import_jsx_runtime = require_jsx_runtime();
var _vec3 = new Vector3();
var _mat4 = new Matrix4();
var _quat = new Quaternion();
var _euler = new Euler();
var _scale = new Vector3();
var _color = new Color();
var SHOWCASE_WALLS = [
	{
		row: 2,
		col: 3,
		orientation: "H",
		owner: "blue",
		placedAtTurn: 1
	},
	{
		row: 2,
		col: 5,
		orientation: "V",
		owner: "red",
		placedAtTurn: 2
	},
	{
		row: 4,
		col: 1,
		orientation: "H",
		owner: "red",
		placedAtTurn: 3
	},
	{
		row: 4,
		col: 4,
		orientation: "V",
		owner: "blue",
		placedAtTurn: 4
	},
	{
		row: 5,
		col: 4,
		orientation: "H",
		owner: "red",
		placedAtTurn: 5
	},
	{
		row: 5,
		col: 2,
		orientation: "V",
		owner: "blue",
		placedAtTurn: 6
	},
	{
		row: 3,
		col: 6,
		orientation: "H",
		owner: "blue",
		placedAtTurn: 7
	}
];
var SHOWCASE_POS = {
	blue: {
		row: 6,
		col: 3
	},
	red: {
		row: 2,
		col: 4
	}
};
var PALETTES = {
	walnut: {
		bg: "#161210",
		fog: "#161210",
		groove: "#2a1a10",
		brass: "#d4a652",
		brassRough: .24,
		table: "#1e1814",
		tileLight: "#fbf4e8",
		tileDark: "#decab0",
		bluePawn: "#1259f5",
		bluePawnDeep: "#0939b8",
		blueEmissive: "#0c43cf",
		blueWall: "#2259d4",
		blueGlow: "#3b8aff",
		redPawn: "#e51731",
		redPawnDeep: "#b00c22",
		redEmissive: "#c20e28",
		redWall: "#cf2438",
		redGlow: "#ff4d63",
		slotDot: "#8a7250"
	},
	obsidian: {
		bg: "#0c1017",
		fog: "#0c1017",
		groove: "#0e131b",
		brass: "#9bb2cf",
		brassRough: .2,
		table: "#11161f",
		tileLight: "#e2ebf4",
		tileDark: "#9fb0c6",
		bluePawn: "#0d5eff",
		bluePawnDeep: "#083db8",
		blueEmissive: "#0e49dc",
		blueWall: "#0c78d4",
		blueGlow: "#388eff",
		redPawn: "#eb1a38",
		redPawnDeep: "#b30d26",
		redEmissive: "#c8122f",
		redWall: "#d6243f",
		redGlow: "#ff4d69",
		slotDot: "#495b74"
	},
	jungle: {
		bg: "#0e1a12",
		fog: "#0e1a12",
		groove: "#132418",
		brass: "#c49a45",
		brassRough: .28,
		table: "#132217",
		tileLight: "#d8e3c7",
		tileDark: "#8eb07c",
		bluePawn: "#0d5cff",
		bluePawnDeep: "#083dbf",
		blueEmissive: "#0c47d6",
		blueWall: "#0d6fc7",
		blueGlow: "#388bff",
		redPawn: "#ea1830",
		redPawnDeep: "#b20e21",
		redEmissive: "#c7122a",
		redWall: "#cf2338",
		redGlow: "#ff5266",
		slotDot: "#5d8a5e"
	},
	ice: {
		bg: "#0c1b29",
		fog: "#0c1b29",
		groove: "#102a40",
		brass: "#dceeff",
		brassRough: .16,
		table: "#12263a",
		tileLight: "#f0f8ff",
		tileDark: "#b2d4ec",
		bluePawn: "#0842f5",
		bluePawnDeep: "#052ca8",
		blueEmissive: "#0837cf",
		blueWall: "#1254db",
		blueGlow: "#2979ff",
		redPawn: "#e61430",
		redPawnDeep: "#ab0a20",
		redEmissive: "#c40f29",
		redWall: "#d11f38",
		redGlow: "#ff4a61",
		slotDot: "#74a3c7"
	},
	lava: {
		bg: "#190b0a",
		fog: "#190b0a",
		groove: "#451208",
		brass: "#e08b3e",
		brassRough: .26,
		table: "#240f0c",
		tileLight: "#8c442d",
		tileDark: "#59291d",
		bluePawn: "#1264ff",
		bluePawnDeep: "#0a43c2",
		blueEmissive: "#0e52e8",
		blueWall: "#1a68e0",
		blueGlow: "#3b90ff",
		redPawn: "#f21834",
		redPawnDeep: "#bd0c24",
		redEmissive: "#d6132f",
		redWall: "#dc243c",
		redGlow: "#ff526b",
		slotDot: "#c2410c"
	},
	galaxy: {
		bg: "#09091a",
		fog: "#09091a",
		groove: "#151238",
		brass: "#c4b5fd",
		brassRough: .2,
		table: "#0e0d24",
		tileLight: "#5a529e",
		tileDark: "#36306c",
		bluePawn: "#1268ff",
		bluePawnDeep: "#0a44c4",
		blueEmissive: "#0e56eb",
		blueWall: "#1d76f2",
		blueGlow: "#4093ff",
		redPawn: "#f51b3a",
		redPawnDeep: "#bd0d27",
		redEmissive: "#d91433",
		redWall: "#de2444",
		redGlow: "#ff526e",
		slotDot: "#818cf8"
	}
};
function StudioEnvironment() {
	const { gl, scene } = useThree();
	import_react$1.useEffect(() => {
		const pmrem = new PMREMGenerator(gl);
		const envTex = pmrem.fromScene(new RoomEnvironment(), .04).texture;
		scene.environment = envTex;
		return () => {
			scene.environment = null;
			envTex.dispose();
			pmrem.dispose();
		};
	}, [gl, scene]);
	return null;
}
function CameraController({ isShowcaseMode, cameraPreset, activeTurn, cameraResetNonce, cameraLocked, cameraZoomCommand, isSoftwareGl, containerRef }) {
	const { camera, size, invalidate } = useThree();
	const controlsRef = import_react$1.useRef(null);
	const transitionActive = import_react$1.useRef(!cameraLocked);
	const userInteracted = import_react$1.useRef(cameraLocked);
	const programmaticUpdate = import_react$1.useRef(false);
	const orbitAngle = import_react$1.useRef(.32);
	const lockedSnapshotRef = import_react$1.useRef(null);
	const wasLockedRef = import_react$1.useRef(cameraLocked);
	const zoomGoalDistRef = import_react$1.useRef(null);
	const lastZoomNonceRef = import_react$1.useRef(cameraZoomCommand?.nonce ?? 0);
	const lastTelemetryRef = import_react$1.useRef("");
	const prevTriggersRef = import_react$1.useRef({
		cameraPreset,
		activeTurn,
		cameraResetNonce,
		isShowcaseMode,
		width: size.width,
		height: size.height
	});
	const syncCameraAttributes = import_react$1.useMemo(() => {
		return (locked, targetVec) => {
			const el = containerRef.current;
			if (!el) return;
			const dist = camera.position.distanceTo(targetVec);
			const posStr = `${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)}`;
			const tgtStr = `${targetVec.x.toFixed(3)},${targetVec.y.toFixed(3)},${targetVec.z.toFixed(3)}`;
			const distStr = dist.toFixed(3);
			const sig = `${locked ? "1" : "0"}|${posStr}|${tgtStr}|${distStr}`;
			if (sig === lastTelemetryRef.current) return;
			lastTelemetryRef.current = sig;
			el.dataset.cameraLocked = locked ? "true" : "false";
			el.dataset.cameraPos = posStr;
			el.dataset.cameraTarget = tgtStr;
			el.dataset.cameraDistance = distStr;
		};
	}, [camera, containerRef]);
	const computeTargetPos = import_react$1.useMemo(() => {
		const fovRad = MathUtils.degToRad(36);
		const halfFovV = Math.tan(fovRad / 2);
		return (aspect, preset, turn, showcase) => {
			const halfFovH = halfFovV * Math.max(.36, aspect);
			const boardHalfW = FRAME_OUTER_SPAN * .54;
			const boardHalfD = (FRAME_OUTER_SPAN + RACK_EXTENSION_Z * 2) * .56;
			if (showcase) {
				const fitW = boardHalfW * 1.18 / halfFovH;
				const fitH = boardHalfD * 1.52 / halfFovV;
				const dist = Math.max(fitW, fitH);
				return new Vector3(Math.sin(orbitAngle.current) * dist * .58, dist * .72, Math.cos(orbitAngle.current) * dist * .58);
			}
			if (preset === "top") {
				const fitW = boardHalfW * 1.08 / halfFovH;
				const fitH = boardHalfD * 1.38 / halfFovV;
				return new Vector3(0, Math.max(fitW, fitH), .45);
			}
			const fitW = boardHalfW * (aspect < .75 ? 1.1 : 1.12) / halfFovH;
			const fitH = boardHalfD * (aspect < .75 ? 1.18 : aspect > 1.85 ? 1.62 : 1.46) / halfFovV;
			const dist = Math.max(fitW, fitH);
			const pitchY = dist * .8;
			const pitchZ = dist * .62;
			if (preset === "player" && turn === "red") return new Vector3(0, pitchY, -pitchZ);
			return new Vector3(0, pitchY, pitchZ);
		};
	}, []);
	import_react$1.useEffect(() => {
		const controls = controlsRef.current;
		const currentTarget = controls ? controls.target : _vec3.set(0, -.1, .52);
		if (cameraLocked && !wasLockedRef.current) {
			lockedSnapshotRef.current = createCameraSnapshot(camera.position, currentTarget);
			transitionActive.current = false;
			zoomGoalDistRef.current = null;
			userInteracted.current = true;
			if (controls) {
				programmaticUpdate.current = true;
				controls.enableDamping = false;
				controls.update();
				programmaticUpdate.current = false;
			}
			syncCameraAttributes(true, currentTarget);
			invalidate();
		} else if (!cameraLocked && wasLockedRef.current) {
			lockedSnapshotRef.current = null;
			transitionActive.current = false;
			zoomGoalDistRef.current = null;
			userInteracted.current = true;
			prevTriggersRef.current = {
				cameraPreset,
				activeTurn,
				cameraResetNonce,
				isShowcaseMode,
				width: size.width,
				height: size.height
			};
			if (controls) controls.enableDamping = !isSoftwareGl;
			syncCameraAttributes(false, currentTarget);
			invalidate();
		}
		wasLockedRef.current = cameraLocked;
	}, [
		cameraLocked,
		camera,
		cameraPreset,
		activeTurn,
		cameraResetNonce,
		isShowcaseMode,
		size.width,
		size.height,
		isSoftwareGl,
		invalidate,
		syncCameraAttributes
	]);
	import_react$1.useEffect(() => {
		const nextTriggers = {
			cameraPreset,
			activeTurn,
			cameraResetNonce,
			isShowcaseMode,
			width: size.width,
			height: size.height
		};
		const shouldMove = shouldTriggerAutoTransition(prevTriggersRef.current, nextTriggers, cameraLocked);
		prevTriggersRef.current = nextTriggers;
		if (shouldMove) {
			zoomGoalDistRef.current = null;
			userInteracted.current = false;
			transitionActive.current = true;
			invalidate();
		}
	}, [
		cameraPreset,
		activeTurn,
		cameraResetNonce,
		isShowcaseMode,
		size.width,
		size.height,
		cameraLocked,
		invalidate
	]);
	import_react$1.useEffect(() => {
		if (!cameraZoomCommand || cameraZoomCommand.nonce === lastZoomNonceRef.current) return;
		lastZoomNonceRef.current = cameraZoomCommand.nonce;
		if (cameraLocked || isShowcaseMode) return;
		const controls = controlsRef.current;
		const currentTarget = controls ? controls.target : _vec3.set(0, -.1, .52);
		const currentDist = zoomGoalDistRef.current !== null ? zoomGoalDistRef.current : distanceBetween(camera.position, currentTarget);
		transitionActive.current = false;
		userInteracted.current = true;
		zoomGoalDistRef.current = computeZoomTargetDistance(currentDist, cameraZoomCommand.direction, cameraLocked);
		invalidate();
	}, [
		cameraZoomCommand,
		cameraLocked,
		isShowcaseMode,
		camera,
		invalidate
	]);
	useFrame((_, rawDelta) => {
		const dt = Math.min(rawDelta, .05);
		const aspect = size.width / Math.max(1, size.height);
		const controls = controlsRef.current;
		if (cameraLocked) {
			if (!lockedSnapshotRef.current) {
				const initTarget = controls ? controls.target : _vec3.set(0, -.1, .52);
				lockedSnapshotRef.current = createCameraSnapshot(camera.position, initTarget);
			}
			const snap = lockedSnapshotRef.current;
			const driftedPos = Math.abs(camera.position.x - snap.position.x) > 1e-5 || Math.abs(camera.position.y - snap.position.y) > 1e-5 || Math.abs(camera.position.z - snap.position.z) > 1e-5;
			const driftedTarget = controls !== null && (Math.abs(controls.target.x - snap.target.x) > 1e-5 || Math.abs(controls.target.y - snap.target.y) > 1e-5 || Math.abs(controls.target.z - snap.target.z) > 1e-5);
			if (driftedPos || driftedTarget) {
				camera.position.set(snap.position.x, snap.position.y, snap.position.z);
				if (controls) {
					programmaticUpdate.current = true;
					controls.target.set(snap.target.x, snap.target.y, snap.target.z);
					controls.update();
					programmaticUpdate.current = false;
				} else camera.lookAt(snap.target.x, snap.target.y, snap.target.z);
			}
			syncCameraAttributes(true, controls ? controls.target : _vec3.set(snap.target.x, snap.target.y, snap.target.z));
			return;
		}
		if (isShowcaseMode) {
			orbitAngle.current += dt * (isSoftwareGl ? .06 : .14);
			const target = computeTargetPos(aspect, cameraPreset, activeTurn, true);
			if (isSoftwareGl) camera.position.copy(target);
			else camera.position.lerp(target, 1 - Math.exp(-3.2 * dt));
			if (controls) {
				programmaticUpdate.current = true;
				controls.target.set(0, -.35, .25);
				controls.update();
				programmaticUpdate.current = false;
			} else camera.lookAt(0, -.35, .25);
			syncCameraAttributes(false, controls ? controls.target : _vec3.set(0, -.35, .25));
			return;
		}
		if (zoomGoalDistRef.current !== null) {
			const targetVec = controls ? controls.target : _vec3.set(0, -.1, .52);
			const { distance: nextDist, settled } = stepSmoothDistance(distanceBetween(camera.position, targetVec), zoomGoalDistRef.current, dt, isSoftwareGl ? 12 : 10);
			const nextPos = computePositionAtDistance(camera.position, targetVec, nextDist);
			camera.position.set(nextPos.x, nextPos.y, nextPos.z);
			if (controls) {
				programmaticUpdate.current = true;
				controls.update();
				programmaticUpdate.current = false;
			}
			if (settled) zoomGoalDistRef.current = null;
			else if (isSoftwareGl) invalidate();
			syncCameraAttributes(false, targetVec);
			return;
		}
		if (transitionActive.current && !userInteracted.current) {
			const target = computeTargetPos(aspect, cameraPreset, activeTurn, false);
			const lookZ = computeFollowTargetZ(aspect, cameraPreset, activeTurn);
			const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-5.5 * dt);
			camera.position.lerp(target, alpha);
			if (controls) {
				programmaticUpdate.current = true;
				controls.target.lerp(_vec3.set(0, -.1, lookZ), alpha);
				controls.update();
				programmaticUpdate.current = false;
			}
			if (camera.position.distanceTo(target) < .04) {
				camera.position.copy(target);
				if (controls) {
					programmaticUpdate.current = true;
					controls.target.set(0, -.1, lookZ);
					controls.update();
					programmaticUpdate.current = false;
				}
				transitionActive.current = false;
			}
		}
		syncCameraAttributes(false, controls ? controls.target : _vec3.set(0, -.1, .52));
	});
	return /* @__PURE__ */ import_jsx_runtime.jsx(OrbitControls, {
		ref: controlsRef,
		makeDefault: true,
		enabled: !cameraLocked && !isShowcaseMode,
		enableDamping: !isSoftwareGl && !cameraLocked,
		dampingFactor: .07,
		enablePan: false,
		enableRotate: !cameraLocked && !isShowcaseMode,
		enableZoom: !cameraLocked && !isShowcaseMode,
		touches: {
			ONE: TOUCH.ROTATE,
			TWO: TOUCH.DOLLY_PAN
		},
		minDistance: 9,
		maxDistance: 54,
		minPolarAngle: .08,
		maxPolarAngle: Math.PI * .44,
		onStart: () => {
			if (cameraLocked) return;
			userInteracted.current = true;
			transitionActive.current = false;
			zoomGoalDistRef.current = null;
		},
		onChange: () => {
			if (cameraLocked) return;
			if (isSoftwareGl && !programmaticUpdate.current) invalidate();
		}
	});
}
/**
* Sculpted composite 3D pawn (8 parts: felt pad, brass base ring, LatheGeometry body,
* brass collar, crown ring, enamel finial gem, contact shadow, and turn halo ring).
*/
var PawnMesh = import_react$1.memo(function PawnMesh({ player, coord, isActiveTurn, isWinner, palette, shadowMap, isSoftwareGl }) {
	const groupRef = import_react$1.useRef(null);
	const ringRef = import_react$1.useRef(null);
	const animRef = import_react$1.useRef({
		fromX: cellToWorld(coord.row, coord.col)[0],
		fromZ: cellToWorld(coord.row, coord.col)[1],
		toX: cellToWorld(coord.row, coord.col)[0],
		toZ: cellToWorld(coord.row, coord.col)[1],
		progress: 1,
		isJump: false,
		initialized: false
	});
	const { invalidate } = useThree();
	const bodyGeom = import_react$1.useMemo(() => {
		const pts = [
			new Vector2(0, .08),
			new Vector2(.32, .08),
			new Vector2(.31, .14),
			new Vector2(.24, .24),
			new Vector2(.18, .42),
			new Vector2(.145, .62),
			new Vector2(.22, .72),
			new Vector2(.17, .8),
			new Vector2(.2, .88),
			new Vector2(.12, .96),
			new Vector2(0, .98)
		];
		return new LatheGeometry(pts, 28);
	}, []);
	import_react$1.useEffect(() => () => bodyGeom.dispose(), [bodyGeom]);
	import_react$1.useEffect(() => {
		const [tx, tz] = cellToWorld(coord.row, coord.col);
		const a = animRef.current;
		if (!a.initialized) {
			a.fromX = tx;
			a.fromZ = tz;
			a.toX = tx;
			a.toZ = tz;
			a.progress = 1;
			a.initialized = true;
			if (groupRef.current) groupRef.current.position.set(tx, 0, tz);
			return;
		}
		if (Math.abs(a.toX - tx) > .01 || Math.abs(a.toZ - tz) > .01) {
			const curX = groupRef.current ? groupRef.current.position.x : a.toX;
			const curZ = groupRef.current ? groupRef.current.position.z : a.toZ;
			a.fromX = curX;
			a.fromZ = curZ;
			a.toX = tx;
			a.toZ = tz;
			a.isJump = Math.hypot(tx - curX, tz - curZ) > CELL_PITCH * 1.25;
			a.progress = 0;
			invalidate();
		}
	}, [
		coord.row,
		coord.col,
		invalidate
	]);
	useFrame((state, rawDelta) => {
		const dt = Math.min(rawDelta, .05);
		const g = groupRef.current;
		if (!g) return;
		const a = animRef.current;
		if (a.progress < 1) {
			a.progress = Math.min(1, a.progress + dt * (a.isJump ? 3 : 3.6));
			const t = a.progress;
			const ease = 1 - Math.pow(1 - t, 3);
			const x = MathUtils.lerp(a.fromX, a.toX, ease);
			const z = MathUtils.lerp(a.fromZ, a.toZ, ease);
			const arcHeight = a.isJump ? .85 : .42;
			const y = Math.sin(t * Math.PI) * arcHeight;
			g.position.set(x, 0 + y, z);
			const stretch = t < .5 ? 1 + Math.sin(t * Math.PI * 2) * .06 : 1 - Math.sin((t - .5) * Math.PI * 2) * .04;
			g.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
			if (isSoftwareGl && a.progress < 1) invalidate();
		} else {
			const bob = isWinner ? Math.abs(Math.sin(state.clock.elapsedTime * 5)) * .28 : isActiveTurn ? Math.sin(state.clock.elapsedTime * 2.6) * .025 + .025 : 0;
			g.position.set(a.toX, 0 + bob, a.toZ);
			g.scale.set(1, 1, 1);
		}
		if (ringRef.current) {
			ringRef.current.rotation.z += dt * .6;
			const scale = isActiveTurn ? 1 + Math.sin(state.clock.elapsedTime * 3.5) * .04 : .85;
			ringRef.current.scale.setScalar(scale);
		}
	});
	const mainColor = player === "blue" ? palette.bluePawn : palette.redPawn;
	const emissiveColor = player === "blue" ? palette.blueEmissive : palette.redEmissive;
	const glowColor = player === "blue" ? palette.blueGlow : palette.redGlow;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("group", {
		ref: groupRef,
		castShadow: !isSoftwareGl,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.008,
					0
				],
				rotation: [
					-Math.PI / 2,
					0,
					0
				],
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("planeGeometry", { args: [.92, .92] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshBasicMaterial", {
					map: shadowMap,
					transparent: true,
					opacity: .58,
					depthWrite: false
				})]
			}),
			(isActiveTurn || isWinner) && /* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				ref: ringRef,
				position: [
					0,
					.015,
					0
				],
				rotation: [
					-Math.PI / 2,
					0,
					0
				],
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("ringGeometry", { args: [
					.35,
					.44,
					32
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshBasicMaterial", {
					color: glowColor,
					transparent: true,
					opacity: isWinner ? .95 : .78,
					side: 2
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.022,
					0
				],
				receiveShadow: !isSoftwareGl,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("cylinderGeometry", { args: [
					.34,
					.35,
					.044,
					24
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: "#181513",
					roughness: .92,
					metalness: 0
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.064,
					0
				],
				castShadow: !isSoftwareGl,
				receiveShadow: !isSoftwareGl,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("cylinderGeometry", { args: [
					.33,
					.35,
					.048,
					28
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: palette.brass,
					metalness: .92,
					roughness: palette.brassRough
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				geometry: bodyGeom,
				castShadow: !isSoftwareGl,
				receiveShadow: !isSoftwareGl,
				children: /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: mainColor,
					emissive: emissiveColor,
					emissiveIntensity: isWinner ? .36 : isActiveTurn ? .22 : .14,
					roughness: .26,
					metalness: .34
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.65,
					0
				],
				rotation: [
					Math.PI / 2,
					0,
					0
				],
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("torusGeometry", { args: [
					.17,
					.022,
					8,
					20
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: palette.brass,
					metalness: .92,
					roughness: palette.brassRough
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.89,
					0
				],
				rotation: [
					Math.PI / 2,
					0,
					0
				],
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("torusGeometry", { args: [
					.185,
					.018,
					8,
					20
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: palette.brass,
					metalness: .92,
					roughness: palette.brassRough
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					1.07,
					0
				],
				castShadow: !isSoftwareGl,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("sphereGeometry", { args: [
					.115,
					16,
					12
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: mainColor,
					emissive: emissiveColor,
					emissiveIntensity: isWinner ? .72 : isActiveTurn ? .36 : .2,
					roughness: .2,
					metalness: .36
				})]
			})
		]
	});
});
/**
* Placed composite wall barrier with animated drop-in transition into the groove slot.
*/
var PlacedWallMesh = import_react$1.memo(function PlacedWallMesh({ wall, wallBodyGeom, wallCapGeom, bodyMat, trimMat, isSoftwareGl }) {
	const groupRef = import_react$1.useRef(null);
	const progress = import_react$1.useRef(isSoftwareGl ? 1 : 0);
	const [wx, wz] = wallAnchorToWorld(wall.row, wall.col);
	const targetY = GROOVE_FLOOR_Y + WALL_HEIGHT / 2;
	useFrame((_, rawDelta) => {
		if (progress.current < 1 && groupRef.current) {
			progress.current = Math.min(1, progress.current + Math.min(rawDelta, .05) * 4.2);
			const t = progress.current;
			const ease = 1 - Math.pow(1 - t, 3);
			const bounce = t > .72 ? Math.sin((t - .72) / .28 * Math.PI) * .06 : 0;
			groupRef.current.position.y = MathUtils.lerp(targetY + 1.45, targetY, ease) + bounce;
		}
	});
	return /* @__PURE__ */ import_jsx_runtime.jsxs("group", {
		ref: groupRef,
		position: [
			wx,
			isSoftwareGl ? targetY : targetY + 1.45,
			wz
		],
		rotation: [
			0,
			wallRotationY(wall.orientation),
			0
		],
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
			geometry: wallBodyGeom,
			material: bodyMat,
			castShadow: !isSoftwareGl,
			receiveShadow: !isSoftwareGl
		}), /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
			geometry: wallCapGeom,
			material: trimMat,
			position: [
				0,
				WALL_HEIGHT / 2 - .015,
				0
			],
			castShadow: !isSoftwareGl
		})]
	});
});
/**
* 3D Confetti burst using InstancedMesh around the winning pawn.
*/
function VictoryConfetti({ winnerPos, visible }) {
	const count = 72;
	const meshRef = import_react$1.useRef(null);
	const particles = import_react$1.useRef([]);
	import_react$1.useEffect(() => {
		if (!visible || !meshRef.current) return;
		const [wx, wz] = cellToWorld(winnerPos.row, winnerPos.col);
		const paletteHex = [
			"#fbbf24",
			"#60a5fa",
			"#f87171",
			"#f8fafc",
			"#34d399",
			"#a78bfa"
		];
		particles.current = [];
		for (let i = 0; i < count; i++) {
			const angle = i / count * Math.PI * 2 + Math.random() * .4;
			const speed = 1.6 + Math.random() * 3.4;
			particles.current.push({
				x: wx,
				y: 1,
				z: wz,
				vx: Math.cos(angle) * speed,
				vy: 3.4 + Math.random() * 3.2,
				vz: Math.sin(angle) * speed,
				rx: Math.random() * Math.PI,
				ry: Math.random() * Math.PI,
				rz: Math.random() * Math.PI,
				vrx: (Math.random() - .5) * 9,
				vry: (Math.random() - .5) * 9
			});
			_color.set(paletteHex[i % paletteHex.length]);
			meshRef.current.setColorAt(i, _color);
		}
		if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
		meshRef.current.computeBoundingSphere();
	}, [
		visible,
		winnerPos.row,
		winnerPos.col
	]);
	useFrame((_, rawDelta) => {
		if (!visible || !meshRef.current || particles.current.length === 0) return;
		const dt = Math.min(rawDelta, .05);
		const arr = particles.current;
		for (let i = 0; i < arr.length; i++) {
			const p = arr[i];
			p.vy -= 5.8 * dt;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.z += p.vz * dt;
			p.rx += p.vrx * dt;
			p.ry += p.vry * dt;
			if (p.y < -.5) {
				p.y = 4.5 + Math.random() * 1.5;
				p.vy = .2;
			}
			_euler.set(p.rx, p.ry, p.rz);
			_quat.setFromEuler(_euler);
			_vec3.set(p.x, p.y, p.z);
			_scale.set(1, 1, 1);
			_mat4.compose(_vec3, _quat, _scale);
			meshRef.current.setMatrixAt(i, _mat4);
		}
		meshRef.current.instanceMatrix.needsUpdate = true;
	});
	if (!visible) return null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("instancedMesh", {
		ref: meshRef,
		args: [
			void 0,
			void 0,
			count
		],
		frustumCulled: false,
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: [
			.16,
			.03,
			.28
		] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
			roughness: .35,
			metalness: .55
		})]
	});
}
/**
* Software WebGL paced invalidator for showcase animation so headless Chromium stays snappy.
*/
function SoftwareRenderPacer({ isSoftwareGl, active }) {
	const { invalidate } = useThree();
	import_react$1.useEffect(() => {
		if (!isSoftwareGl || !active) return;
		const timer = window.setTimeout(() => invalidate(), 100);
		return () => window.clearTimeout(timer);
	}, [
		isSoftwareGl,
		active,
		invalidate
	]);
	return null;
}
function MazeBoardScene({ gameState, isShowcaseMode, interactive, inputMode, theme, cameraPreset, showLegalMoves, showPathHint, smartHint, pendingWall, cameraResetNonce, cameraLocked = false, cameraZoomCommand, onCellClick, onWallPlace, onPreviewWall, onInvalidWallAttempt, isSoftwareGl, isLowPower, containerRef }) {
	const { gl, invalidate } = useThree();
	const palette = PALETTES[theme];
	const [hoveredWall, setHoveredWall] = import_react$1.useState(null);
	const [hoveredCell, setHoveredCell] = import_react$1.useState(null);
	const pointerDownPosRef = import_react$1.useRef({
		x: 0,
		y: 0,
		active: false
	});
	const tilePointerDownRef = import_react$1.useRef({
		x: 0,
		y: 0,
		active: false
	});
	const lastWallPlaceTimeRef = import_react$1.useRef(0);
	const lastPawnMoveTimeRef = import_react$1.useRef(0);
	const textures = import_react$1.useMemo(() => {
		const maxAniso = gl.capabilities?.getMaxAnisotropy?.() ?? 4;
		return createProceduralTexturePack(Math.min(maxAniso, isSoftwareGl ? 1 : isLowPower ? 4 : 8));
	}, [
		gl,
		isSoftwareGl,
		isLowPower
	]);
	import_react$1.useEffect(() => () => textures.dispose(), [textures]);
	const tileGeom = import_react$1.useMemo(() => new RoundedBoxGeometry(1, .16, 1, 1, .032), []);
	const wallBodyGeom = import_react$1.useMemo(() => new RoundedBoxGeometry(WALL_LENGTH, WALL_HEIGHT, WALL_THICKNESS, 1, .024), []);
	const wallCapGeom = import_react$1.useMemo(() => new RoundedBoxGeometry(WALL_LENGTH - .06, .045, WALL_THICKNESS + .015, 1, .01), []);
	const reserveWallGeom = import_react$1.useMemo(() => new RoundedBoxGeometry(WALL_THICKNESS, WALL_HEIGHT * .72, .62, 1, .018), []);
	const studGeom = import_react$1.useMemo(() => new CylinderGeometry(.11, .13, .12, 16), []);
	const legalRingGeom = import_react$1.useMemo(() => new RingGeometry(.24, .36, 28), []);
	const legalDiscGeom = import_react$1.useMemo(() => new CircleGeometry(.14, 24), []);
	const legalDiscHoverGeom = import_react$1.useMemo(() => new CircleGeometry(.23, 24), []);
	import_react$1.useEffect(() => () => {
		tileGeom.dispose();
		wallBodyGeom.dispose();
		wallCapGeom.dispose();
		reserveWallGeom.dispose();
		studGeom.dispose();
		legalRingGeom.dispose();
		legalDiscGeom.dispose();
		legalDiscHoverGeom.dispose();
	}, [
		tileGeom,
		wallBodyGeom,
		wallCapGeom,
		reserveWallGeom,
		studGeom,
		legalRingGeom,
		legalDiscGeom,
		legalDiscHoverGeom
	]);
	const sharedMats = import_react$1.useMemo(() => {
		const isWalnut = theme === "walnut";
		const frameMap = theme === "walnut" ? textures.walnutMap : theme === "obsidian" ? textures.obsidianMap : theme === "jungle" ? textures.jungleFrameMap : theme === "ice" ? textures.iceFrameMap : theme === "lava" ? textures.lavaFrameMap : textures.galaxyFrameMap;
		const frame = new MeshStandardMaterial({
			color: "#ffffff",
			map: frameMap,
			...isWalnut && !isSoftwareGl ? {
				bumpMap: textures.walnutBump,
				bumpScale: .03
			} : {},
			roughness: isWalnut ? .54 : theme === "ice" ? .24 : .36,
			metalness: theme === "obsidian" || theme === "galaxy" ? .42 : theme === "ice" ? .28 : .08
		});
		const brass = new MeshStandardMaterial({
			color: palette.brass,
			metalness: .9,
			roughness: palette.brassRough
		});
		const tileLightMap = isWalnut ? textures.tileLightMap : theme === "obsidian" ? textures.obsidianTileMap : textures.themedTileMap;
		const tileDarkMap = isWalnut ? textures.tileDarkMap : theme === "obsidian" ? textures.obsidianTileMap : textures.themedTileMap;
		const tileLight = new MeshStandardMaterial({
			color: palette.tileLight,
			map: tileLightMap,
			...!isSoftwareGl ? {
				bumpMap: textures.tileBump,
				bumpScale: .012
			} : {},
			roughness: theme === "ice" ? .22 : isWalnut ? .58 : .44,
			metalness: theme === "galaxy" ? .32 : theme === "ice" ? .16 : .06
		});
		const tileDark = new MeshStandardMaterial({
			color: palette.tileDark,
			map: tileDarkMap,
			...!isSoftwareGl ? {
				bumpMap: textures.tileBump,
				bumpScale: .012
			} : {},
			roughness: theme === "ice" ? .28 : isWalnut ? .64 : .48,
			metalness: theme === "galaxy" ? .36 : theme === "ice" ? .18 : .08
		});
		const blueWall = new MeshStandardMaterial({
			color: palette.blueWall,
			roughness: .34,
			metalness: .18
		});
		const redWall = new MeshStandardMaterial({
			color: palette.redWall,
			roughness: .34,
			metalness: .18
		});
		const anchorIdle = new MeshBasicMaterial({
			color: palette.slotDot,
			transparent: true,
			opacity: .45
		});
		const anchorWallMode = new MeshBasicMaterial({
			color: "#f5d27a",
			transparent: true,
			opacity: .68
		});
		const wallTrim = new MeshStandardMaterial({
			color: palette.brass,
			metalness: .88,
			roughness: .22
		});
		const wallTrimLatest = new MeshStandardMaterial({
			color: "#f5d27a",
			metalness: .88,
			roughness: .22,
			emissive: "#f59e0b",
			emissiveIntensity: .22
		});
		const makeRingMat = (color, opacity) => new MeshBasicMaterial({
			color,
			transparent: true,
			opacity,
			side: 2
		});
		const makeDiscMat = (color, opacity) => new MeshBasicMaterial({
			color,
			transparent: true,
			opacity
		});
		return {
			frame,
			brass,
			tileLight,
			tileDark,
			blueWall,
			redWall,
			wallTrim,
			wallTrimLatest,
			anchorIdle,
			anchorWallMode,
			legalRingBlue: makeRingMat(palette.blueGlow, .78),
			legalRingBlueHover: makeRingMat(palette.blueGlow, .98),
			legalRingRed: makeRingMat(palette.redGlow, .78),
			legalRingRedHover: makeRingMat(palette.redGlow, .98),
			legalRingJump: makeRingMat("#f59e0b", .78),
			legalRingJumpHover: makeRingMat("#f59e0b", .98),
			legalDiscBlue: makeDiscMat(palette.blueGlow, .32),
			legalDiscBlueHover: makeDiscMat(palette.blueGlow, .55),
			legalDiscRed: makeDiscMat(palette.redGlow, .32),
			legalDiscRedHover: makeDiscMat(palette.redGlow, .55),
			legalDiscJump: makeDiscMat("#fbbf24", .32),
			legalDiscJumpHover: makeDiscMat("#fbbf24", .55)
		};
	}, [
		theme,
		textures,
		palette,
		isSoftwareGl
	]);
	import_react$1.useEffect(() => () => {
		Object.values(sharedMats).forEach((m) => m.dispose());
	}, [sharedMats]);
	const anchorGeom = import_react$1.useMemo(() => new CircleGeometry(.065, 10), []);
	const pathPipGeom = import_react$1.useMemo(() => new CylinderGeometry(.075, .09, .024, 14), []);
	const smartHintPipGeom = import_react$1.useMemo(() => new CylinderGeometry(.09, .105, .028, 14), []);
	const smartHintPipMat = import_react$1.useMemo(() => new MeshStandardMaterial({
		color: "#34d399",
		emissive: "#10b981",
		emissiveIntensity: .75,
		transparent: true,
		opacity: .8
	}), []);
	const pathPipBlueMat = import_react$1.useMemo(() => new MeshStandardMaterial({
		color: palette.blueGlow,
		emissive: palette.bluePawn,
		emissiveIntensity: .7,
		transparent: true,
		opacity: .72
	}), [palette.blueGlow, palette.bluePawn]);
	const pathPipRedMat = import_react$1.useMemo(() => new MeshStandardMaterial({
		color: palette.redGlow,
		emissive: palette.redPawn,
		emissiveIntensity: .7,
		transparent: true,
		opacity: .72
	}), [palette.redGlow, palette.redPawn]);
	import_react$1.useEffect(() => () => {
		anchorGeom.dispose();
		pathPipGeom.dispose();
		smartHintPipGeom.dispose();
		smartHintPipMat.dispose();
	}, [
		anchorGeom,
		pathPipGeom,
		smartHintPipGeom,
		smartHintPipMat
	]);
	import_react$1.useEffect(() => () => {
		pathPipBlueMat.dispose();
		pathPipRedMat.dispose();
	}, [pathPipBlueMat, pathPipRedMat]);
	const activeWalls = isShowcaseMode ? SHOWCASE_WALLS : gameState.walls;
	const activePositions = isShowcaseMode ? SHOWCASE_POS : gameState.positions;
	const blueReserve = isShowcaseMode ? 6 : gameState.wallsLeft.blue;
	const redReserve = isShowcaseMode ? 6 : gameState.wallsLeft.red;
	const legalMoves = import_react$1.useMemo(() => {
		if (isShowcaseMode || !interactive || !showLegalMoves || gameState.winner !== null) return [];
		if (inputMode !== "move") return [];
		return getLegalMoves(gameState, gameState.turn);
	}, [
		gameState,
		isShowcaseMode,
		interactive,
		showLegalMoves,
		inputMode
	]);
	const legalKeySet = import_react$1.useMemo(() => {
		const set = /* @__PURE__ */ new Set();
		for (const m of legalMoves) set.add(`${m.row},${m.col}`);
		return set;
	}, [legalMoves]);
	const legalJumpKeySet = import_react$1.useMemo(() => {
		const set = /* @__PURE__ */ new Set();
		for (const m of legalMoves) {
			const kind = classifyPawnMove(gameState, gameState.turn, m);
			if (kind === "jump" || kind === "diagonal") set.add(`${m.row},${m.col}`);
		}
		return set;
	}, [legalMoves, gameState]);
	const shortestPath = import_react$1.useMemo(() => {
		if (isShowcaseMode || !showPathHint || gameState.winner !== null) return [];
		return getShortestPath(gameState.walls, gameState.positions[gameState.turn], gameState.turn);
	}, [
		gameState,
		isShowcaseMode,
		showPathHint
	]);
	const wallOrientation = inputMode === "wallV" ? "V" : "H";
	const activeWallsLeft = gameState.wallsLeft[gameState.turn];
	const isWallMode = interactive && !isShowcaseMode && activeWallsLeft > 0 && (inputMode === "wallH" || inputMode === "wallV");
	const activeGhost = isWallMode ? pendingWall ? {
		row: pendingWall.row,
		col: pendingWall.col,
		orientation: pendingWall.orientation
	} : hoveredWall ? {
		row: hoveredWall.row,
		col: hoveredWall.col,
		orientation: wallOrientation
	} : null : null;
	const ghostValidation = import_react$1.useMemo(() => {
		if (!isWallMode || !activeGhost) return null;
		return validateWallPlacement(gameState, activeGhost.row, activeGhost.col, activeGhost.orientation, gameState.turn);
	}, [
		isWallMode,
		activeGhost,
		gameState
	]);
	import_react$1.useEffect(() => {
		if (isWallMode) invalidate();
		else setHoveredWall(null);
	}, [
		isWallMode,
		inputMode,
		invalidate
	]);
	import_react$1.useEffect(() => {
		setHoveredCell(null);
		tilePointerDownRef.current.active = false;
		document.body.style.cursor = "default";
		return () => {
			document.body.style.cursor = "default";
		};
	}, [
		gameState.turn,
		inputMode,
		interactive,
		isShowcaseMode
	]);
	const handleWallPlaneDown = (e) => {
		if (!isWallMode) return;
		e.stopPropagation();
		pointerDownPosRef.current = {
			x: e.nativeEvent.clientX,
			y: e.nativeEvent.clientY,
			active: true
		};
		const anchor = worldToWallAnchor(e.point.x, e.point.z);
		if (!hoveredWall || hoveredWall.row !== anchor.row || hoveredWall.col !== anchor.col) {
			setHoveredWall(anchor);
			invalidate();
		}
	};
	const handleWallPlaneMove = (e) => {
		if (!isWallMode) return;
		e.stopPropagation();
		const anchor = worldToWallAnchor(e.point.x, e.point.z);
		if (!hoveredWall || hoveredWall.row !== anchor.row || hoveredWall.col !== anchor.col) {
			setHoveredWall(anchor);
			invalidate();
		}
	};
	const handleWallPlaneClick = (e) => {
		if (!isWallMode) return;
		e.stopPropagation();
		if (pointerDownPosRef.current.active) {
			const dist = Math.hypot(e.nativeEvent.clientX - pointerDownPosRef.current.x, e.nativeEvent.clientY - pointerDownPosRef.current.y);
			pointerDownPosRef.current.active = false;
			if (dist > 10) return;
		}
		const now = performance.now();
		if (now - lastWallPlaceTimeRef.current < 320) return;
		const anchor = worldToWallAnchor(e.point.x, e.point.z);
		const val = validateWallPlacement(gameState, anchor.row, anchor.col, wallOrientation, gameState.turn);
		if (val.valid) {
			lastWallPlaceTimeRef.current = now;
			onWallPlace(anchor.row, anchor.col, wallOrientation);
			setHoveredWall(null);
			onPreviewWall?.(null);
		} else {
			setHoveredWall(anchor);
			onPreviewWall?.({
				row: anchor.row,
				col: anchor.col,
				orientation: wallOrientation
			});
			onInvalidWallAttempt(val.reason);
		}
		invalidate();
	};
	const cells = import_react$1.useMemo(() => {
		const arr = [];
		for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
			const [x, z] = cellToWorld(r, c);
			arr.push({
				row: r,
				col: c,
				x,
				z,
				light: (r + c) % 2 === 0
			});
		}
		return arr;
	}, []);
	const anchors = import_react$1.useMemo(() => {
		const arr = [];
		for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
			const [x, z] = wallAnchorToWorld(r, c);
			arr.push({
				row: r,
				col: c,
				x,
				z
			});
		}
		return arr;
	}, []);
	const totalFrameZ = FRAME_OUTER_SPAN + RACK_EXTENSION_Z * 2;
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ import_jsx_runtime.jsx("color", {
			attach: "background",
			args: [palette.bg]
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx("fog", {
			attach: "fog",
			args: [
				palette.fog,
				26,
				62
			]
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx(StudioEnvironment, {}),
		/* @__PURE__ */ import_jsx_runtime.jsx("hemisphereLight", { args: [
			"#c8d8f0",
			"#3d2c20",
			.85
		] }),
		/* @__PURE__ */ import_jsx_runtime.jsx("directionalLight", {
			position: [
				11,
				17,
				10
			],
			intensity: 1.65,
			color: "#fff1db",
			castShadow: !isSoftwareGl,
			"shadow-mapSize": isLowPower ? [512, 512] : [1024, 1024],
			"shadow-camera-left": -10,
			"shadow-camera-right": 10,
			"shadow-camera-top": 10,
			"shadow-camera-bottom": -10,
			"shadow-camera-near": 4,
			"shadow-camera-far": 42,
			"shadow-bias": -5e-4,
			"shadow-normalBias": .02
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx("directionalLight", {
			position: [
				-10,
				8,
				-11
			],
			intensity: .62,
			color: "#9cc2f5"
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx(CameraController, {
			isShowcaseMode,
			cameraPreset,
			activeTurn: gameState.turn,
			cameraResetNonce,
			cameraLocked,
			cameraZoomCommand,
			isSoftwareGl,
			containerRef
		}),
		/* @__PURE__ */ import_jsx_runtime.jsx(SoftwareRenderPacer, {
			isSoftwareGl,
			active: isShowcaseMode || gameState.winner !== null
		}),
		/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
			position: [
				0,
				-.78,
				0
			],
			rotation: [
				-Math.PI / 2,
				0,
				0
			],
			receiveShadow: !isSoftwareGl,
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("planeGeometry", { args: [120, 120] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
				color: palette.table,
				roughness: .9,
				metalness: .05
			})]
		}),
		/* @__PURE__ */ import_jsx_runtime.jsxs("group", { children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				position: [
					0,
					-.47,
					0
				],
				receiveShadow: !isSoftwareGl,
				castShadow: !isSoftwareGl,
				material: sharedMats.frame,
				children: /* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: [
					FRAME_OUTER_SPAN,
					.68,
					totalFrameZ
				] })
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					GROOVE_FLOOR_Y - .02,
					0
				],
				receiveShadow: !isSoftwareGl,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: [
					GRID_SPAN + .14,
					.04,
					GRID_SPAN + .14
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: palette.groove,
					roughness: .88,
					metalness: .08
				})]
			}),
			[
				{
					pos: [
						0,
						-.02,
						-(HALF_GRID + FRAME_MARGIN / 2)
					],
					args: [
						FRAME_OUTER_SPAN,
						.14,
						FRAME_MARGIN
					]
				},
				{
					pos: [
						0,
						-.02,
						HALF_GRID + FRAME_MARGIN / 2
					],
					args: [
						FRAME_OUTER_SPAN,
						.14,
						FRAME_MARGIN
					]
				},
				{
					pos: [
						-(HALF_GRID + FRAME_MARGIN / 2),
						-.02,
						0
					],
					args: [
						FRAME_MARGIN,
						.14,
						GRID_SPAN
					]
				},
				{
					pos: [
						HALF_GRID + FRAME_MARGIN / 2,
						-.02,
						0
					],
					args: [
						FRAME_MARGIN,
						.14,
						GRID_SPAN
					]
				}
			].map((side, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				position: side.pos,
				receiveShadow: !isSoftwareGl,
				material: sharedMats.frame,
				children: /* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: side.args })
			}, idx)),
			[
				{
					pos: [
						0,
						.056,
						-(HALF_GRID + .08)
					],
					args: [
						GRID_SPAN + .24,
						.015,
						.055
					]
				},
				{
					pos: [
						0,
						.056,
						HALF_GRID + .08
					],
					args: [
						GRID_SPAN + .24,
						.015,
						.055
					]
				},
				{
					pos: [
						-(HALF_GRID + .08),
						.056,
						0
					],
					args: [
						.055,
						.015,
						GRID_SPAN + .16
					]
				},
				{
					pos: [
						HALF_GRID + .08,
						.056,
						0
					],
					args: [
						.055,
						.015,
						GRID_SPAN + .16
					]
				}
			].map((strip, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				position: strip.pos,
				material: sharedMats.brass,
				children: /* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: strip.args })
			}, idx)),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.062,
					-(HALF_GRID + .38)
				],
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: [
					GRID_SPAN - .8,
					.025,
					.14
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: palette.blueGlow,
					emissive: palette.bluePawn,
					emissiveIntensity: .55,
					roughness: .25
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.062,
					HALF_GRID + .38
				],
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("boxGeometry", { args: [
					GRID_SPAN - .8,
					.025,
					.14
				] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
					color: palette.redGlow,
					emissive: palette.redPawn,
					emissiveIntensity: .55,
					roughness: .25
				})]
			}),
			[
				[-1, -1],
				[1, -1],
				[-1, 1],
				[1, 1]
			].map(([sx, sz], i) => /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				position: [
					sx * (FRAME_OUTER_SPAN / 2 - .34),
					-.02,
					sz * (totalFrameZ / 2 - .32)
				],
				geometry: studGeom,
				material: sharedMats.brass
			}, i)),
			Array.from({ length: blueReserve }).map((_, i) => /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				geometry: reserveWallGeom,
				material: sharedMats.blueWall,
				position: reserveWallSlotPosition("blue", i),
				castShadow: !isSoftwareGl,
				receiveShadow: !isSoftwareGl
			}, `res-b-${i}`)),
			Array.from({ length: redReserve }).map((_, i) => /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
				geometry: reserveWallGeom,
				material: sharedMats.redWall,
				position: reserveWallSlotPosition("red", i),
				castShadow: !isSoftwareGl,
				receiveShadow: !isSoftwareGl
			}, `res-r-${i}`)),
			cells.map((cell) => {
				const key = `${cell.row},${cell.col}`;
				const isLegal = legalKeySet.has(key);
				const isHovered = hoveredCell !== null && hoveredCell.row === cell.row && hoveredCell.col === cell.col;
				const isJumpTarget = isLegal && legalJumpKeySet.has(key);
				return /* @__PURE__ */ import_jsx_runtime.jsxs("group", {
					position: [
						cell.x,
						-.08,
						cell.z
					],
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
						geometry: tileGeom,
						material: cell.light ? sharedMats.tileLight : sharedMats.tileDark,
						receiveShadow: !isSoftwareGl,
						onPointerDown: interactive && !isShowcaseMode && inputMode === "move" ? (e) => {
							tilePointerDownRef.current = {
								x: e.nativeEvent.clientX,
								y: e.nativeEvent.clientY,
								active: true
							};
						} : void 0,
						onPointerOver: interactive && !isShowcaseMode && inputMode === "move" && isLegal ? (e) => {
							e.stopPropagation();
							setHoveredCell({
								row: cell.row,
								col: cell.col
							});
							document.body.style.cursor = "pointer";
							invalidate();
						} : void 0,
						onPointerOut: interactive && !isShowcaseMode && inputMode === "move" && isLegal ? () => {
							setHoveredCell(null);
							document.body.style.cursor = "default";
							invalidate();
						} : void 0,
						onClick: interactive && !isShowcaseMode && inputMode === "move" ? (e) => {
							e.stopPropagation();
							if (tilePointerDownRef.current.active) {
								const dist = Math.hypot(e.nativeEvent.clientX - tilePointerDownRef.current.x, e.nativeEvent.clientY - tilePointerDownRef.current.y);
								tilePointerDownRef.current.active = false;
								if (dist > 10) return;
							}
							const now = performance.now();
							if (now - lastPawnMoveTimeRef.current < 260) return;
							if (isLegal) {
								lastPawnMoveTimeRef.current = now;
								document.body.style.cursor = "default";
								setHoveredCell(null);
							}
							onCellClick({
								row: cell.row,
								col: cell.col
							});
						} : void 0
					}), isLegal && /* @__PURE__ */ import_jsx_runtime.jsxs("group", {
						position: [
							0,
							.092,
							0
						],
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
							rotation: [
								-Math.PI / 2,
								0,
								0
							],
							geometry: legalRingGeom,
							material: isJumpTarget ? isHovered ? sharedMats.legalRingJumpHover : sharedMats.legalRingJump : gameState.turn === "blue" ? isHovered ? sharedMats.legalRingBlueHover : sharedMats.legalRingBlue : isHovered ? sharedMats.legalRingRedHover : sharedMats.legalRingRed
						}), /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
							rotation: [
								-Math.PI / 2,
								0,
								0
							],
							geometry: isHovered ? legalDiscHoverGeom : legalDiscGeom,
							material: isJumpTarget ? isHovered ? sharedMats.legalDiscJumpHover : sharedMats.legalDiscJump : gameState.turn === "blue" ? isHovered ? sharedMats.legalDiscBlueHover : sharedMats.legalDiscBlue : isHovered ? sharedMats.legalDiscRedHover : sharedMats.legalDiscRed
						})]
					})]
				}, `${cell.row}-${cell.col}`);
			}),
			anchors.map((a) => {
				const isHovered = isWallMode && activeGhost !== null && activeGhost.row === a.row && activeGhost.col === a.col;
				return /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
					geometry: anchorGeom,
					material: isWallMode ? sharedMats.anchorWallMode : sharedMats.anchorIdle,
					position: [
						a.x,
						GROOVE_FLOOR_Y + .015,
						a.z
					],
					rotation: [
						-Math.PI / 2,
						0,
						0
					],
					scale: isHovered ? 1.75 : isWallMode ? 1.15 : .68
				}, `anc-${a.row}-${a.col}`);
			}),
			shortestPath.slice(1).map((step, i) => {
				const [sx, sz] = cellToWorld(step.row, step.col);
				return /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
					position: [
						sx,
						.025,
						sz
					],
					geometry: pathPipGeom,
					material: gameState.turn === "blue" ? pathPipBlueMat : pathPipRedMat
				}, `hint-${i}`);
			}),
			smartHint && !isShowcaseMode && /* @__PURE__ */ import_jsx_runtime.jsxs("group", { children: [smartHint.action.type === "move" ? (() => {
				const [hx, hz] = cellToWorld(smartHint.action.to.row, smartHint.action.to.col);
				return /* @__PURE__ */ import_jsx_runtime.jsxs("group", {
					position: [
						hx,
						.032,
						hz
					],
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
						rotation: [
							-Math.PI / 2,
							0,
							0
						],
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("ringGeometry", { args: [
							.28,
							.43,
							28
						] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshBasicMaterial", {
							color: "#10b981",
							transparent: true,
							opacity: .95,
							side: 2
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
						position: [
							0,
							.14,
							0
						],
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("octahedronGeometry", { args: [.14, 0] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
							color: "#34d399",
							emissive: "#10b981",
							emissiveIntensity: .85,
							roughness: .2
						})]
					})]
				});
			})() : (() => {
				const [wx, wz] = wallAnchorToWorld(smartHint.action.wall.row, smartHint.action.wall.col);
				return /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
					geometry: wallBodyGeom,
					position: [
						wx,
						.325,
						wz
					],
					rotation: [
						0,
						wallRotationY(smartHint.action.wall.orientation),
						0
					],
					children: /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
						color: "#34d399",
						emissive: "#10b981",
						emissiveIntensity: .8,
						transparent: true,
						opacity: .72
					})
				});
			})(), smartHint.path.slice(1).map((step, i) => {
				const [px, pz] = cellToWorld(step.row, step.col);
				return /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
					position: [
						px,
						.03,
						pz
					],
					geometry: smartHintPipGeom,
					material: smartHintPipMat
				}, `sh-path-${i}`);
			})] }),
			isWallMode && /* @__PURE__ */ import_jsx_runtime.jsxs("mesh", {
				position: [
					0,
					.04,
					0
				],
				rotation: [
					-Math.PI / 2,
					0,
					0
				],
				onPointerDown: handleWallPlaneDown,
				onPointerMove: handleWallPlaneMove,
				onPointerLeave: () => {
					pointerDownPosRef.current.active = false;
					setHoveredWall(null);
					invalidate();
				},
				onClick: handleWallPlaneClick,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("planeGeometry", { args: [GRID_SPAN + .2, GRID_SPAN + .2] }), /* @__PURE__ */ import_jsx_runtime.jsx("meshBasicMaterial", { visible: false })]
			}),
			activeWalls.map((wall, idx) => /* @__PURE__ */ import_jsx_runtime.jsx(PlacedWallMesh, {
				wall,
				wallBodyGeom,
				wallCapGeom,
				bodyMat: wall.owner === "blue" ? sharedMats.blueWall : sharedMats.redWall,
				trimMat: !isShowcaseMode && idx === activeWalls.length - 1 ? sharedMats.wallTrimLatest : sharedMats.wallTrim,
				isSoftwareGl
			}, `w-${wall.row}-${wall.col}-${wall.orientation}-${idx}`)),
			isWallMode && activeGhost && (() => {
				const [gx, gz] = wallAnchorToWorld(activeGhost.row, activeGhost.col);
				const isValid = ghostValidation?.valid ?? false;
				return /* @__PURE__ */ import_jsx_runtime.jsx("mesh", {
					geometry: wallBodyGeom,
					position: [
						gx,
						-.075 + .28 + .08,
						gz
					],
					rotation: [
						0,
						wallRotationY(activeGhost.orientation),
						0
					],
					children: /* @__PURE__ */ import_jsx_runtime.jsx("meshStandardMaterial", {
						color: isValid ? "#22c55e" : "#ef4444",
						emissive: isValid ? "#16a34a" : "#dc2626",
						emissiveIntensity: .5,
						transparent: true,
						opacity: .62,
						roughness: .3
					})
				});
			})(),
			/* @__PURE__ */ import_jsx_runtime.jsx(PawnMesh, {
				player: "blue",
				coord: activePositions.blue,
				isActiveTurn: !isShowcaseMode && gameState.winner === null && gameState.turn === "blue",
				isWinner: !isShowcaseMode && gameState.winner === "blue",
				palette,
				shadowMap: textures.shadowDiscMap,
				isSoftwareGl
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(PawnMesh, {
				player: "red",
				coord: activePositions.red,
				isActiveTurn: !isShowcaseMode && gameState.winner === null && gameState.turn === "red",
				isWinner: !isShowcaseMode && gameState.winner === "red",
				palette,
				shadowMap: textures.shadowDiscMap,
				isSoftwareGl
			}),
			!isShowcaseMode && gameState.winner !== null && /* @__PURE__ */ import_jsx_runtime.jsx(VictoryConfetti, {
				winnerPos: gameState.positions[gameState.winner],
				visible: true
			})
		] })
	] });
}
var GameBoard3D = (props) => {
	const isSoftwareGl = import_react$1.useMemo(() => detectSoftwareWebGL(), []);
	const isLowPower = import_react$1.useMemo(() => detectLowPowerDevice(), []);
	const [contextLost, setContextLost] = import_react$1.useState(false);
	const glCleanupRef = import_react$1.useRef(null);
	const containerRef = import_react$1.useRef(null);
	import_react$1.useEffect(() => {
		return () => {
			if (glCleanupRef.current) {
				glCleanupRef.current();
				glCleanupRef.current = null;
			}
		};
	}, []);
	if (contextLost) return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "w-full h-full flex items-center justify-center bg-[#161210] text-[#f5efe6] p-6 text-center",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "font-display text-xl font-semibold mb-2",
				children: "3D display paused"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "text-sm text-[#c7baa9] mb-4",
				children: "WebGL graphics context was interrupted. Tap below to restore the board."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				onClick: () => setContextLost(false),
				className: "px-5 py-2.5 rounded-lg bg-[#d4a652] text-[#161210] font-semibold text-sm cursor-pointer",
				children: "Restore Board"
			})
		] })
	});
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		ref: containerRef,
		className: "w-full h-full absolute inset-0 touch-none",
		"data-testid": "game-canvas-container",
		children: /* @__PURE__ */ import_jsx_runtime.jsx(Canvas, {
			camera: {
				fov: 36,
				near: .5,
				far: 120,
				position: [
					0,
					11.4,
					9.9
				]
			},
			dpr: isSoftwareGl ? 1 : isLowPower ? [1, 1.5] : [1, 2],
			shadows: !isSoftwareGl,
			frameloop: isSoftwareGl ? "demand" : "always",
			gl: {
				antialias: !isSoftwareGl,
				powerPreference: "high-performance",
				toneMapping: 4,
				toneMappingExposure: 1.08
			},
			onCreated: ({ gl }) => {
				if (glCleanupRef.current) glCleanupRef.current();
				const dom = gl.domElement;
				const handleLost = (e) => {
					e.preventDefault();
					setContextLost(true);
				};
				const handleRestored = () => {
					setContextLost(false);
				};
				dom.addEventListener("webglcontextlost", handleLost);
				dom.addEventListener("webglcontextrestored", handleRestored);
				glCleanupRef.current = () => {
					dom.removeEventListener("webglcontextlost", handleLost);
					dom.removeEventListener("webglcontextrestored", handleRestored);
				};
			},
			children: /* @__PURE__ */ import_jsx_runtime.jsx(MazeBoardScene, {
				...props,
				isSoftwareGl,
				isLowPower,
				containerRef
			})
		})
	});
};
// node_modules/lucide-react/dist/esm/shared/src/utils.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var toCamelCase = (string) => string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) => p2 ? p2.toUpperCase() : p1.toLowerCase());
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
	return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var hasA11yProp = (props) => {
	for (const prop in props) if (prop.startsWith("aria-") || prop === "role" || prop === "title") return true;
};
// node_modules/lucide-react/dist/esm/defaultAttributes.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
};
// node_modules/lucide-react/dist/esm/Icon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Icon = import_react.forwardRef(({ color = "currentColor", size = 24, strokeWidth = 2, absoluteStrokeWidth, className = "", children, iconNode, ...rest }, ref) => import_react.createElement("svg", {
	ref,
	...defaultAttributes,
	width: size,
	height: size,
	stroke: color,
	strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
	className: mergeClasses("lucide", className),
	...!children && !hasA11yProp(rest) && { "aria-hidden": "true" },
	...rest
}, [...iconNode.map(([tag, attrs]) => import_react.createElement(tag, attrs)), ...Array.isArray(children) ? children : [children]]));
// node_modules/lucide-react/dist/esm/createLucideIcon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var createLucideIcon = (iconName, iconNode) => {
	const Component = import_react.forwardRef(({ className, ...props }, ref) => import_react.createElement(Icon, {
		ref,
		iconNode,
		className: mergeClasses(`lucide-${toKebabCase(toPascalCase(iconName))}`, `lucide-${iconName}`, className),
		...props
	}));
	Component.displayName = toPascalCase(iconName);
	return Component;
};
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowLeft = createLucideIcon("arrow-left", [["path", {
	d: "m12 19-7-7 7-7",
	key: "1l729n"
}], ["path", {
	d: "M19 12H5",
	key: "x3x0zl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Award = createLucideIcon("award", [["path", {
	d: "m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526",
	key: "1yiouv"
}], ["circle", {
	cx: "12",
	cy: "8",
	r: "6",
	key: "1vp47v"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BookOpen = createLucideIcon("book-open", [["path", {
	d: "M12 7v14",
	key: "1akyts"
}], ["path", {
	d: "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
	key: "ruj8y"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Calendar = createLucideIcon("calendar", [
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["rect", {
		width: "18",
		height: "18",
		x: "3",
		y: "4",
		rx: "2",
		key: "1hopcy"
	}],
	["path", {
		d: "M3 10h18",
		key: "8toen8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Check = createLucideIcon("check", [["path", {
	d: "M20 6 9 17l-5-5",
	key: "1gmf2c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronLeft = createLucideIcon("chevron-left", [["path", {
	d: "m15 18-6-6 6-6",
	key: "1wnfg3"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronRight = createLucideIcon("chevron-right", [["path", {
	d: "m9 18 6-6-6-6",
	key: "mthhwq"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Coins = createLucideIcon("coins", [
	["circle", {
		cx: "8",
		cy: "8",
		r: "6",
		key: "3yglwk"
	}],
	["path", {
		d: "M18.09 10.37A6 6 0 1 1 10.34 18",
		key: "t5s6rm"
	}],
	["path", {
		d: "M7 6h1v4",
		key: "1obek4"
	}],
	["path", {
		d: "m16.71 13.88.7.71-2.82 2.82",
		key: "1rbuyh"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Cpu = createLucideIcon("cpu", [
	["path", {
		d: "M12 20v2",
		key: "1lh1kg"
	}],
	["path", {
		d: "M12 2v2",
		key: "tus03m"
	}],
	["path", {
		d: "M17 20v2",
		key: "1rnc9c"
	}],
	["path", {
		d: "M17 2v2",
		key: "11trls"
	}],
	["path", {
		d: "M2 12h2",
		key: "1t8f8n"
	}],
	["path", {
		d: "M2 17h2",
		key: "7oei6x"
	}],
	["path", {
		d: "M2 7h2",
		key: "asdhe0"
	}],
	["path", {
		d: "M20 12h2",
		key: "1q8mjw"
	}],
	["path", {
		d: "M20 17h2",
		key: "1fpfkl"
	}],
	["path", {
		d: "M20 7h2",
		key: "1o8tra"
	}],
	["path", {
		d: "M7 20v2",
		key: "4gnj0m"
	}],
	["path", {
		d: "M7 2v2",
		key: "1i4yhu"
	}],
	["rect", {
		x: "4",
		y: "4",
		width: "16",
		height: "16",
		rx: "2",
		key: "1vbyd7"
	}],
	["rect", {
		x: "8",
		y: "8",
		width: "8",
		height: "8",
		rx: "1",
		key: "z9xiuo"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileText = createLucideIcon("file-text", [
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
		key: "1rqfz7"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M10 9H8",
		key: "b1mrlr"
	}],
	["path", {
		d: "M16 13H8",
		key: "t4e002"
	}],
	["path", {
		d: "M16 17H8",
		key: "z1uh3a"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Flame = createLucideIcon("flame", [["path", {
	d: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
	key: "1slcih"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var History = createLucideIcon("history", [
	["path", {
		d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
		key: "1357e3"
	}],
	["path", {
		d: "M3 3v5h5",
		key: "1xhq8a"
	}],
	["path", {
		d: "M12 7v5l4 2",
		key: "1fdv2h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var House = createLucideIcon("house", [["path", {
	d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
	key: "5wwlr5"
}], ["path", {
	d: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
	key: "r6nss1"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Lightbulb = createLucideIcon("lightbulb", [
	["path", {
		d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
		key: "1gvzjb"
	}],
	["path", {
		d: "M9 18h6",
		key: "x1upvd"
	}],
	["path", {
		d: "M10 22h4",
		key: "ceow96"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var LockOpen = createLucideIcon("lock-open", [["rect", {
	width: "18",
	height: "11",
	x: "3",
	y: "11",
	rx: "2",
	ry: "2",
	key: "1w4ew1"
}], ["path", {
	d: "M7 11V7a5 5 0 0 1 9.9-1",
	key: "1mm8w8"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Lock = createLucideIcon("lock", [["rect", {
	width: "18",
	height: "11",
	x: "3",
	y: "11",
	rx: "2",
	ry: "2",
	key: "1w4ew1"
}], ["path", {
	d: "M7 11V7a5 5 0 0 1 10 0v4",
	key: "fwvmzm"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Mail = createLucideIcon("mail", [["path", {
	d: "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",
	key: "132q7q"
}], ["rect", {
	x: "2",
	y: "4",
	width: "20",
	height: "16",
	rx: "2",
	key: "izxlao"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Move = createLucideIcon("move", [
	["path", {
		d: "M12 2v20",
		key: "t6zp3m"
	}],
	["path", {
		d: "m15 19-3 3-3-3",
		key: "11eu04"
	}],
	["path", {
		d: "m19 9 3 3-3 3",
		key: "1mg7y2"
	}],
	["path", {
		d: "M2 12h20",
		key: "9i4pu4"
	}],
	["path", {
		d: "m5 9-3 3 3 3",
		key: "j64kie"
	}],
	["path", {
		d: "m9 5 3-3 3 3",
		key: "l8vdw6"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pause = createLucideIcon("pause", [["rect", {
	x: "14",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "kaeet6"
}], ["rect", {
	x: "5",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "1wsw3u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Play = createLucideIcon("play", [["path", {
	d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
	key: "10ikf1"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RotateCcw = createLucideIcon("rotate-ccw", [["path", {
	d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
	key: "1357e3"
}], ["path", {
	d: "M3 3v5h5",
	key: "1xhq8a"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RotateCw = createLucideIcon("rotate-cw", [["path", {
	d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8",
	key: "1p45f6"
}], ["path", {
	d: "M21 3v5h-5",
	key: "1q7to0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Settings = createLucideIcon("settings", [["path", {
	d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
	key: "1i5ecw"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "3",
	key: "1v7zrd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldCheck = createLucideIcon("shield-check", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SkipBack = createLucideIcon("skip-back", [["path", {
	d: "M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z",
	key: "15892j"
}], ["path", {
	d: "M3 20V4",
	key: "1ptbpl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trash2 = createLucideIcon("trash-2", [
	["path", {
		d: "M10 11v6",
		key: "nco0om"
	}],
	["path", {
		d: "M14 11v6",
		key: "outv1u"
	}],
	["path", {
		d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
		key: "miytrc"
	}],
	["path", {
		d: "M3 6h18",
		key: "d0wm0j"
	}],
	["path", {
		d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
		key: "e791ji"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trophy = createLucideIcon("trophy", [
	["path", {
		d: "M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978",
		key: "1n3hpd"
	}],
	["path", {
		d: "M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978",
		key: "rfe1zi"
	}],
	["path", {
		d: "M18 9h1.5a1 1 0 0 0 0-5H18",
		key: "7xy6bh"
	}],
	["path", {
		d: "M4 22h16",
		key: "57wxv0"
	}],
	["path", {
		d: "M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z",
		key: "1mhfuq"
	}],
	["path", {
		d: "M6 9H4.5a1 1 0 0 1 0-5H6",
		key: "tex48p"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Undo2 = createLucideIcon("undo-2", [["path", {
	d: "M9 14 4 9l5-5",
	key: "102s5s"
}], ["path", {
	d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",
	key: "f3b9sd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Users = createLucideIcon("users", [
	["path", {
		d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
		key: "1yyitq"
	}],
	["path", {
		d: "M16 3.128a4 4 0 0 1 0 7.744",
		key: "16gr8j"
	}],
	["path", {
		d: "M22 21v-2a4 4 0 0 0-3-3.87",
		key: "kshegd"
	}],
	["circle", {
		cx: "9",
		cy: "7",
		r: "4",
		key: "nufk8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Volume2 = createLucideIcon("volume-2", [
	["path", {
		d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
		key: "uqj9uw"
	}],
	["path", {
		d: "M16 9a5 5 0 0 1 0 6",
		key: "1q6k2b"
	}],
	["path", {
		d: "M19.364 18.364a9 9 0 0 0 0-12.728",
		key: "ijwkga"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var VolumeX = createLucideIcon("volume-x", [
	["path", {
		d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
		key: "uqj9uw"
	}],
	["line", {
		x1: "22",
		x2: "16",
		y1: "9",
		y2: "15",
		key: "1ewh16"
	}],
	["line", {
		x1: "16",
		x2: "22",
		y1: "9",
		y2: "15",
		key: "5ykzw1"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var X = createLucideIcon("x", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomIn = createLucideIcon("zoom-in", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "11",
		x2: "11",
		y1: "8",
		y2: "14",
		key: "1vmskp"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomOut = createLucideIcon("zoom-out", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
// src/components/CameraControls.tsx
var CameraControls = ({ cameraLocked, onZoomIn, onZoomOut, onToggleLock, onResetCamera, orientation = "vertical", className = "" }) => {
	const isVertical = orientation === "vertical";
	const containerClasses = isVertical ? "flex flex-col items-center gap-1 p-1 rounded-2xl" : "flex flex-row items-center gap-1 p-1 rounded-xl";
	const btnBase = "min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] [@media(max-height:500px)]:min-w-[34px] [@media(max-height:500px)]:min-h-[34px] rounded-xl flex items-center justify-center transition active:scale-95 shrink-0";
	const normalBtn = "text-[#f2ece4] hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer";
	const lockBtn = cameraLocked ? "bg-[#d4a652] text-[#17120e] hover:bg-[#e1b664] shadow-[0_0_0_1px_rgba(255,243,196,0.45)] cursor-pointer" : "text-[#d9cfc0] hover:bg-white/12 border border-white/12 cursor-pointer";
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		role: "group",
		"aria-label": "Camera controls",
		"data-testid": "camera-controls",
		"data-camera-lock-state": cameraLocked ? "on" : "off",
		className: `pointer-events-auto border shadow-[0_8px_28px_rgba(0,0,0,0.58)] ${cameraLocked ? "border-[#d4a652]/65" : "border-[#d4a652]/25"} ${containerClasses} ${className}`,
		style: { backgroundColor: "rgba(20, 16, 13, 0.92)" },
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				disabled: cameraLocked,
				onClick: (e) => {
					e.currentTarget.blur();
					onZoomIn();
				},
				"aria-label": "Zoom in camera",
				title: cameraLocked ? "Unlock camera to zoom in" : "Zoom In (+)",
				className: `${btnBase} ${normalBtn}`,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomIn, { className: "w-4 h-4 sm:w-[18px] sm:h-[18px]" })
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				disabled: cameraLocked,
				onClick: (e) => {
					e.currentTarget.blur();
					onZoomOut();
				},
				"aria-label": "Zoom out camera",
				title: cameraLocked ? "Unlock camera to zoom out" : "Zoom Out (-)",
				className: `${btnBase} ${normalBtn}`,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomOut, { className: "w-4 h-4 sm:w-[18px] sm:h-[18px]" })
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: isVertical ? "w-6 h-px bg-white/15 my-0.5" : "w-px h-6 bg-white/15 mx-0.5",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				"aria-pressed": cameraLocked,
				onClick: (e) => {
					e.currentTarget.blur();
					onToggleLock();
				},
				"aria-label": cameraLocked ? "Camera Lock is ON. Tap to unlock camera" : "Camera Lock is OFF. Tap to lock camera",
				title: cameraLocked ? "Camera Lock ON (L) — Camera fixed in place" : "Camera Lock OFF (L) — Tap to freeze camera",
				className: `${btnBase} ${isVertical ? "flex-col gap-0.5 px-1 py-1" : "flex-row gap-1 px-2"} ${lockBtn}`,
				children: [cameraLocked ? /* @__PURE__ */ import_jsx_runtime.jsx(Lock, { className: "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" }) : /* @__PURE__ */ import_jsx_runtime.jsx(LockOpen, { className: "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "text-[10px] font-bold tracking-wide leading-none whitespace-nowrap",
					children: cameraLocked ? "ON" : "OFF"
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				disabled: cameraLocked,
				onClick: (e) => {
					e.currentTarget.blur();
					onResetCamera();
				},
				"aria-label": cameraLocked ? "Reset camera (unlock camera first)" : "Reset camera",
				title: cameraLocked ? "Unlock camera to reset view" : "Reset Camera",
				className: `${btnBase} ${normalBtn}`,
				children: /* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4 h-4" })
			})
		]
	});
};
// src/components/GameHud.tsx
var DIFF_LABELS$1 = {
	easy: "Easy",
	medium: "Medium",
	hard: "Hard",
	expert: "Expert"
};
var GameHud = ({ gameState, gameMode, aiDifficulty, aiThinking, inputMode, sfxEnabled, toastMessage, smartHint, matchBadge, pendingWall, onSetInputMode, onRotateWall, onCancelWall, onRequestHint, onDismissHint, onUndo, cameraLocked, onZoomIn, onZoomOut, onToggleCameraLock, onResetCamera, onPause, onToggleMute, onRestart }) => {
	const blueDist = getShortestPathDistance(gameState.walls, gameState.positions.blue, "blue");
	const redDist = getShortestPathDistance(gameState.walls, gameState.positions.red, "red");
	const isVsAI = gameMode === "ai" || gameMode === "daily" || gameMode === "tournament_ai";
	const isLocalTwoPlayer = gameMode === "local" || gameMode === "tournament_local";
	const activePlayer = gameState.turn;
	const activeIsBlue = activePlayer === "blue";
	const activeWallsLeft = gameState.wallsLeft[activePlayer];
	const isHumanTurn = gameState.winner === null && !aiThinking && (!isVsAI || activeIsBlue);
	const canUndo = gameState.winner === null && gameState.history.length > 0 && !aiThinking;
	const isWallMode = isHumanTurn && activeWallsLeft > 0 && (inputMode === "wallH" || inputMode === "wallV");
	const wallOrientation = inputMode === "wallV" ? "V" : "H";
	const pendingValidation = isWallMode && pendingWall ? validateWallPlacement(gameState, pendingWall.row, pendingWall.col, pendingWall.orientation, activePlayer) : null;
	const invalidPendingReason = isWallMode && pendingWall && pendingValidation && !pendingValidation.valid ? wallValidationMessage(pendingValidation.reason) : null;
	const statusNotice = toastMessage ?? invalidPendingReason;
	const showRedTopControls = isLocalTwoPlayer && !activeIsBlue && isHumanTurn;
	const showBlueBottomControls = activeIsBlue && isHumanTurn;
	const showSmartHint = Boolean(smartHint && !aiThinking && gameState.winner === null);
	const renderSmartHintBanner = (compact) => {
		if (!smartHint) return null;
		return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			role: "status",
			"aria-live": "polite",
			className: `pointer-events-auto w-full rounded-xl border border-[#34d399]/55 text-[#d1fae5] shadow-lg flex items-center gap-1.5 ${compact ? "max-w-[460px] px-2.5 py-1 text-[11px] leading-tight" : "max-w-md px-3 py-2 text-xs sm:text-sm gap-2"}`,
			style: { backgroundColor: "rgba(6, 40, 30, 0.94)" },
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx(Lightbulb, { className: `${compact ? "w-3.5 h-3.5" : "w-4 h-4"} text-[#34d399] shrink-0` }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
					className: `flex-1 min-w-0 ${compact ? "truncate" : "leading-snug"}`,
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
							className: "text-[#6ee7b7]",
							children: "Hint:"
						}),
						" ",
						smartHint.reason
					]
				}),
				onDismissHint && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onDismissHint,
					"aria-label": "Dismiss hint",
					className: `${compact ? "w-6 h-6" : "w-7 h-7"} rounded-lg flex items-center justify-center text-[#a7f3d0] hover:bg-white/10 shrink-0 cursor-pointer`,
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: compact ? "w-3.5 h-3.5" : "w-4 h-4" })
				})
			]
		});
	};
	const renderPlayerControlDock = (player) => {
		const isBlue = player === "blue";
		const wallsLeft = gameState.wallsLeft[player];
		const activeAccent = isBlue ? "bg-[#1d6fff] text-white" : "bg-[#e51731] text-white";
		const dockBorder = isBlue ? "border-[#3b82f6]/45" : "border-[#ef4444]/45";
		const dockBg = isBlue ? "rgba(12, 22, 38, 0.95)" : "rgba(38, 14, 18, 0.95)";
		const labelText = isBlue ? "Blue" : "Red";
		const wallModeAccent = isBlue ? "border-[#60a5fa]/45 bg-[#1e3a5f]/85 hover:bg-[#254b7a] text-[#eff6ff]" : "border-[#f87171]/45 bg-[#581c24]/85 hover:bg-[#6f232d] text-[#fef2f2]";
		return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			role: "region",
			"aria-label": `${labelText} player controls`,
			className: `pointer-events-auto flex flex-wrap md:flex-nowrap items-center justify-center gap-1 sm:gap-1.5 [@media(max-height:500px)]:gap-0.5 px-1.5 py-1 sm:p-1.5 [@media(max-height:500px)]:py-0.5 [@media(max-height:500px)]:px-1 rounded-2xl border shadow-[0_12px_32px_rgba(0,0,0,0.68)] max-w-full ${dockBorder}`,
			style: { backgroundColor: dockBg },
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
					className: `hidden sm:inline [@media(max-height:500px)]:hidden text-xs font-bold px-2 whitespace-nowrap shrink-0 ${isBlue ? "text-[#93c5fd]" : "text-[#fca5a5]"}`,
					children: [
						labelText,
						" (",
						wallsLeft,
						"w)"
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					role: "group",
					"aria-label": `${labelText} wall and move controls`,
					className: "flex items-center justify-center gap-1 sm:gap-1",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onSetInputMode("move", player),
							"aria-pressed": inputMode === "move",
							"aria-label": `${labelText} move pawn`,
							className: `min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${inputMode === "move" ? activeAccent : "text-[#f2ece4] hover:bg-white/10"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Move, { className: "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Move" })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							disabled: wallsLeft <= 0,
							onClick: () => onSetInputMode("wallH", player),
							"aria-pressed": inputMode === "wallH",
							"aria-label": `${labelText} horizontal wall`,
							title: "Horizontal Wall (2)",
							className: `min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${inputMode === "wallH" ? activeAccent : "text-[#f2ece4] hover:bg-white/10"}`,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("svg", {
									width: "13",
									height: "13",
									viewBox: "0 0 16 16",
									"aria-hidden": "true",
									className: "shrink-0",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "1.5",
										y: "6.2",
										width: "13",
										height: "3.6",
										rx: "1.2",
										fill: "currentColor"
									})
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "lg:hidden",
									children: "H"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "hidden lg:inline",
									children: "Wall H"
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							disabled: wallsLeft <= 0,
							onClick: () => onSetInputMode("wallV", player),
							"aria-pressed": inputMode === "wallV",
							"aria-label": `${labelText} vertical wall`,
							title: "Vertical Wall (3)",
							className: `min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${inputMode === "wallV" ? activeAccent : "text-[#f2ece4] hover:bg-white/10"}`,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("svg", {
									width: "13",
									height: "13",
									viewBox: "0 0 16 16",
									"aria-hidden": "true",
									className: "shrink-0",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "6.2",
										y: "1.5",
										width: "3.6",
										height: "13",
										rx: "1.2",
										fill: "currentColor"
									})
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "lg:hidden",
									children: "V"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "hidden lg:inline",
									children: "Wall V"
								})
							]
						}),
						onRotateWall && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							disabled: !isWallMode,
							onClick: () => onRotateWall(player),
							"aria-label": `${labelText} rotate wall orientation`,
							title: "Rotate Wall (R)",
							className: `min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 transition ${isWallMode ? `${wallModeAccent} cursor-pointer` : "border-white/10 bg-white/[0.04] text-[#9b9082] opacity-45 cursor-not-allowed"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCw, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Rotate" })]
						}),
						onCancelWall && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							disabled: !isWallMode,
							onClick: () => onCancelWall(player),
							"aria-label": `${labelText} cancel wall placement`,
							title: "Cancel Wall (Esc)",
							className: `min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 transition ${isWallMode ? "border-white/25 bg-black/45 hover:bg-white/15 text-[#f5efe6] cursor-pointer" : "border-white/10 bg-white/[0.04] text-[#9b9082] opacity-45 cursor-not-allowed"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Cancel" })]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "hidden md:block w-px h-6 bg-white/15 mx-0.5 shrink-0",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-center gap-1 pt-0.5 md:pt-0 border-t border-white/10 md:border-t-0 w-full md:w-auto",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: `sm:hidden text-[11px] font-bold mr-auto pl-1.5 whitespace-nowrap ${isBlue ? "text-[#93c5fd]" : "text-[#fca5a5]"}`,
							children: [
								labelText,
								" · ",
								wallsLeft,
								"w"
							]
						}),
						onRequestHint && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onRequestHint(player),
							"aria-label": "Show smart hint",
							"aria-pressed": Boolean(smartHint),
							title: "Smart Hint (H)",
							className: `min-h-[36px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2.5 [@media(max-height:500px)]:px-2 sm:px-3 rounded-xl flex items-center justify-center gap-1 text-xs font-semibold transition cursor-pointer shrink-0 ${smartHint ? "bg-[#059669]/35 text-[#6ee7b7] border border-[#34d399]/50" : "text-[#6ee7b7] hover:bg-[#059669]/20"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Lightbulb, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "[@media(max-height:500px)]:hidden",
								children: "Hint"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							disabled: !canUndo,
							onClick: onUndo,
							"aria-label": "Undo last turn",
							title: "Undo (Z)",
							className: "min-h-[36px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] min-w-[38px] sm:min-w-[40px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 disabled:opacity-35 transition cursor-pointer shrink-0",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { className: "w-4 h-4" })
						})
					]
				})
			]
		});
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-20 pointer-events-none flex flex-col justify-between",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "safe-hud-top w-full flex flex-col gap-1",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "w-full flex items-center justify-between gap-2",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "pointer-events-auto shrink-0 flex items-stretch rounded-xl overflow-hidden border border-[#d4a652]/25 shadow-[0_8px_28px_rgba(0,0,0,0.55)]",
								style: { backgroundColor: "rgba(20, 16, 13, 0.92)" },
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: `px-2.5 py-1.5 sm:px-4 sm:py-2 [@media(max-height:500px)]:px-2 [@media(max-height:500px)]:py-1 flex items-center gap-2 [@media(max-height:500px)]:gap-1.5 transition-colors border-b-2 ${activeIsBlue ? "bg-[#1d6fff]/22 border-[#60a5fa]" : "border-transparent opacity-70"}`,
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
											width: "18",
											height: "18",
											viewBox: "0 0 24 24",
											"aria-hidden": "true",
											className: "shrink-0",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
												cx: "12",
												cy: "7",
												r: "4",
												fill: "#3b8aff"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("path", {
												d: "M7 20h10l-1.5-8h-7L7 20z",
												fill: "#1259f5",
												stroke: "#93c5fd",
												strokeWidth: "1"
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "leading-tight",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "text-[11px] font-semibold tracking-wide text-[#93c5fd] whitespace-nowrap",
												children: ["Blue", isVsAI ? " (You)" : ""]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center gap-1.5 text-xs text-[#f5efe6] font-mono-num",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
														title: "Walls remaining",
														children: [gameState.wallsLeft.blue, "w"]
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "text-[#8a7c6b]",
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
														title: "Shortest path steps",
														className: "text-[#c7baa9]",
														children: [blueDist, "d"]
													})
												]
											})]
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "w-px bg-[#d4a652]/20",
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: `px-2.5 py-1.5 sm:px-4 sm:py-2 [@media(max-height:500px)]:px-2 [@media(max-height:500px)]:py-1 flex items-center gap-2 [@media(max-height:500px)]:gap-1.5 transition-colors border-b-2 ${!activeIsBlue ? "bg-[#e51731]/24 border-[#ff4d63]" : "border-transparent opacity-70"}`,
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
											width: "18",
											height: "18",
											viewBox: "0 0 24 24",
											"aria-hidden": "true",
											className: "shrink-0",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
												cx: "12",
												cy: "7",
												r: "4",
												fill: "#ff4d63"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("path", {
												d: "M7 20h10l-1.5-8h-7L7 20z",
												fill: "#e51731",
												stroke: "#fda4af",
												strokeWidth: "1"
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "leading-tight",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
												className: "text-[11px] font-semibold tracking-wide text-[#fca5a5] whitespace-nowrap",
												children: isVsAI ? `AI ${DIFF_LABELS$1[aiDifficulty]}` : "Red"
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center gap-1.5 text-xs text-[#f5efe6] font-mono-num",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
														title: "Walls remaining",
														children: [gameState.wallsLeft.red, "w"]
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "text-[#8a7c6b]",
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
														title: "Shortest path steps",
														className: "text-[#c7baa9]",
														children: [redDist, "d"]
													})
												]
											})]
										})]
									})
								]
							}),
							showRedTopControls && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "hidden [@media(max-height:500px)]:flex flex-1 justify-center min-w-0",
								children: renderPlayerControlDock("red")
							}),
							!showRedTopControls && showSmartHint && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "hidden [@media(max-height:500px)]:flex flex-1 justify-center min-w-0 px-1",
								children: renderSmartHintBanner(true)
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "pointer-events-auto shrink-0 flex items-center gap-1.5",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										tabIndex: -1,
										onClick: (e) => {
											e.currentTarget.blur();
											onToggleMute();
										},
										"aria-label": sfxEnabled ? "Mute sound" : "Unmute sound",
										className: "w-10 h-10 sm:w-11 sm:h-11 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-xl flex items-center justify-center border border-[#d4a652]/25 text-[#f5efe6] hover:bg-[#2a211b] active:scale-95 transition cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.45)]",
										style: { backgroundColor: "rgba(20, 16, 13, 0.92)" },
										children: sfxEnabled ? /* @__PURE__ */ import_jsx_runtime.jsx(Volume2, { className: "w-4.5 h-4.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(VolumeX, { className: "w-4.5 h-4.5 text-[#f87171]" })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										tabIndex: -1,
										onClick: (e) => {
											e.currentTarget.blur();
											onRestart();
										},
										"aria-label": "Restart match",
										className: "hidden sm:flex [@media(max-height:500px)]:hidden w-11 h-11 rounded-xl items-center justify-center border border-[#d4a652]/25 text-[#f5efe6] hover:bg-[#2a211b] active:scale-95 transition cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.45)]",
										style: { backgroundColor: "rgba(20, 16, 13, 0.92)" },
										children: /* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4.5 h-4.5" })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										tabIndex: -1,
										onClick: (e) => {
											e.currentTarget.blur();
											onPause();
										},
										"aria-label": "Pause game",
										className: "w-10 h-10 sm:w-11 sm:h-11 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-xl flex items-center justify-center border border-[#d4a652]/25 text-[#f5efe6] hover:bg-[#2a211b] active:scale-95 transition cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.45)]",
										style: { backgroundColor: "rgba(20, 16, 13, 0.92)" },
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-4.5 h-4.5" })
									})
								]
							})
						]
					}),
					showRedTopControls && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "w-full flex [@media(max-height:500px)]:hidden justify-center mt-0.5",
						children: renderPlayerControlDock("red")
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "w-full flex items-center justify-between gap-2",
						children: [matchBadge ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "px-2.5 py-1 rounded-lg border border-[#d4a652]/30 text-[11px] font-semibold text-[#d4a652] truncate min-w-0",
							style: { backgroundColor: "rgba(20, 16, 13, 0.88)" },
							children: matchBadge
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex md:hidden [@media(max-height:500px)]:hidden shrink-0",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(CameraControls, {
								orientation: "horizontal",
								cameraLocked,
								onZoomIn,
								onZoomOut,
								onToggleLock: onToggleCameraLock,
								onResetCamera
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "hidden md:flex [@media(max-height:500px)]:flex fixed safe-edge-right top-1/2 -translate-y-1/2 z-20 pointer-events-none",
				children: /* @__PURE__ */ import_jsx_runtime.jsx(CameraControls, {
					orientation: "vertical",
					cameraLocked,
					onZoomIn,
					onZoomOut,
					onToggleLock: onToggleCameraLock,
					onResetCamera
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "safe-hud-bottom w-full flex flex-col items-center gap-1.5 [@media(max-height:500px)]:gap-1",
				children: [
					statusNotice && (() => {
						const isCameraNotice = statusNotice.startsWith("Camera ");
						return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							role: "status",
							"aria-live": "polite",
							className: `px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-medium shadow-lg text-center max-w-md ${isCameraNotice ? "border-[#d4a652]/55 text-[#f8f1e5]" : "border-[#f87171]/50 text-[#fecaca]"}`,
							style: { backgroundColor: isCameraNotice ? "rgba(28, 22, 16, 0.94)" : "rgba(42, 16, 16, 0.94)" },
							children: statusNotice
						});
					})(),
					showSmartHint && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "w-full flex justify-center [@media(max-height:500px)]:hidden",
						children: renderSmartHintBanner(false)
					}),
					aiThinking && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						role: "status",
						"aria-live": "polite",
						className: "px-4 py-1.5 rounded-xl border border-[#f87171]/40 shadow-lg flex flex-col items-center gap-1 min-w-[168px]",
						style: { backgroundColor: "rgba(24, 15, 15, 0.94)" },
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-xs font-semibold tracking-wide text-[#fca5a5]",
							children: [
								"AI Thinking (",
								DIFF_LABELS$1[aiDifficulty],
								")…"
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "w-full h-1 rounded-full bg-[#3a1f1f] overflow-hidden",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-full w-2/5 rounded-full bg-[#f87171] animate-thinking-bar" })
						})]
					}),
					!aiThinking && gameState.winner === null && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "px-3 py-1 [@media(max-height:500px)]:py-0.5 rounded-lg text-[11px] sm:text-xs font-medium tracking-wide border border-white/10 text-center",
						style: { backgroundColor: "rgba(18, 14, 11, 0.88)" },
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: activeIsBlue ? "text-[#93c5fd]" : "text-[#fca5a5]",
								children: activeIsBlue ? "Blue’s turn" : isVsAI ? "AI’s turn" : "Red’s turn"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "mx-1.5 text-[#7a6d5d]",
								"aria-hidden": "true",
								children: "·"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "text-[#c7baa9] font-mono-num",
								children: ["Turn ", gameState.turnCount + 1]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "mx-1.5 text-[#7a6d5d]",
								"aria-hidden": "true",
								children: "·"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-[#c7baa9]",
								children: inputMode === "move" ? "Tap a glowing tile" : activeWallsLeft <= 0 ? "No walls left" : wallOrientation === "H" ? "Horizontal · Tap board to place" : "Vertical · Tap board to place"
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "w-full flex justify-center min-h-[46px] [@media(max-height:500px)]:min-h-[38px]",
						children: [showBlueBottomControls && renderPlayerControlDock("blue"), showRedTopControls && showSmartHint && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "hidden [@media(max-height:500px)]:flex w-full justify-center items-center px-1",
							children: renderSmartHintBanner(true)
						})]
					})
				]
			})
		]
	});
};
// src/components/ErrorBoundary.tsx
var ErrorBoundary = class extends import_react$1.Component {
	constructor(..._args) {
		super(..._args);
		this.state = { hasError: false };
		this.handleReset = () => {
			this.setState({ hasError: false });
			if (this.props.onRetry) this.props.onRetry();
			else if (this.props.variant !== "canvas") window.location.reload();
		};
	}
	static getDerivedStateFromError() {
		return { hasError: true };
	}
	componentDidCatch(error, info) {
		console.error("MAZE MASTER boundary caught an error:", error, info.componentStack);
	}
	render() {
		if (!this.state.hasError) return this.props.children;
		const isCanvas = this.props.variant === "canvas";
		return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			role: "alert",
			className: `${isCanvas ? "absolute inset-0" : "fixed inset-0 min-h-screen"} z-50 flex items-center justify-center bg-[#161210] text-[#f5efe6] safe-overlay-lg text-center`,
			children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "max-w-sm w-full rounded-2xl border border-[#d4a652]/35 bg-[#1d1713] p-6 shadow-2xl",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-xl font-bold text-[#f8f1e5] mb-2",
						children: isCanvas ? "3D Board Unavailable" : "Something went wrong"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-sm text-[#c7baa9] mb-5",
						children: isCanvas ? "The 3D graphics display hit an unexpected error. Your saved progress is safe." : "MAZE MASTER encountered an unexpected error. Your saved progress is safe."
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: this.handleReset,
						className: "w-full min-h-[46px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: isCanvas ? "Reload 3D Board" : "Reload Game" })]
					})
				]
			})
		});
	}
};
// src/game/feedback.ts
/**
* Offline-safe email feedback link builder for MAZE MASTER.
* Never sends data automatically or collects hidden device telemetry.
*/
var FEEDBACK_EMAIL = "devnarayansah88@gmail.com";
var FEEDBACK_SUBJECT = "MAZE MASTER — Player Feedback";
function buildFeedbackBody(options = {}) {
	const playerName = options.playerName?.trim() || "";
	const feedback = options.feedback?.trim() || "";
	const bugDescription = options.bugDescription?.trim() || "";
	const deviceModel = options.deviceModel?.trim() || "";
	const version = options.gameVersion?.trim() || "1.0";
	return [
		"Hello MAZE MASTER team,",
		"",
		"I would like to share the following feedback:",
		"",
		`Player name (optional): ${playerName}`,
		`Feedback or suggestion: ${feedback}`,
		`Bug description (optional): ${bugDescription}`,
		`Device model (optional): ${deviceModel}`,
		`Game version: ${version}`,
		"",
		"Thank you!"
	].join("\n");
}
function buildFeedbackMailto(options = {}) {
	return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}&body=${encodeURIComponent(buildFeedbackBody(options))}`;
}
// src/game/legal.ts
/**
* Accurate legal documents for MAZE MASTER (in-app offline modal content).
* Mirrors docs/privacy-policy.html and docs/terms-of-service.html for GitHub Pages hosting.
*/
var LEGAL_LAST_UPDATED = "December 31, 2026";
var LEGAL_CONTACT_EMAIL = "devnarayansah88@gmail.com";
var PRIVACY_POLICY_SECTIONS = [
	{
		heading: "1. Overview",
		paragraphs: ["MAZE MASTER (\"the Game\") is a 3D strategy board game developed as an independent app. This Privacy Policy explains accurately what data stays on your device, what data may be processed by third-party advertising and consent SDKs on Android, and what privacy choices you have.", "MAZE MASTER does not operate its own user-account server, cloud save database, or custom analytics backend."]
	},
	{
		heading: "2. Local Game Data Stored on Your Device",
		paragraphs: ["To save your preferences and progress offline, MAZE MASTER stores the following data strictly in local device storage (localStorage):"],
		bullets: [
			"Settings (maze-master-settings-v1): board theme, camera view preset, sound effects, background music, legal move highlight, and shortest path guide toggles.",
			"Player Profile & Progression (maze-master-profile-v2): optional player display name (up to 18 characters), chosen avatar, XP, level, coins, total matches (totalMatches), match win/loss statistics, tournament wins (tournamentWins), win streaks, walls placed count, achievements, daily challenge completions, and rewarded match IDs.",
			"Match Replays (maze-master-replays-v2): saved local match move histories for replay playback.",
			"Tournament State (maze-master-tournament-v2): active local or AI tournament progress and round results."
		]
	},
	{
		heading: "3. Advertising & Consent SDK Data (Android App)",
		paragraphs: ["The Android version of MAZE MASTER integrates the Google Mobile Ads SDK (AdMob, via @capacitor-community/admob) and the Google User Messaging Platform (UMP) SDK to support voluntary rewarded video ads (for unlocking a Smart Hint) and occasional post-match interstitial ads.", "When the Android app requests consent information or ads, Google and its advertising partners may automatically collect and process data including:"],
		bullets: [
			"Device or other identifiers, such as the Android Advertising ID.",
			"IP address and approximate location derived from IP address.",
			"App and ad interaction information (such as ad impressions, views, clicks, and reward completions).",
			"Diagnostics and performance information (such as SDK error codes and crash/latency diagnostics)."
		]
	},
	{
		heading: "4. Network Permissions & Offline Play",
		paragraphs: ["The Android app includes the INTERNET and ACCESS_NETWORK_STATE permissions merged by the AdMob plugin solely for consent checks and loading advertisements. The Google Mobile Ads SDK also merges the com.google.android.gms.permission.AD_ID permission, which may allow Google Mobile Ads SDK to access the Android Advertising ID for advertising-related purposes, subject to applicable consent and SDK configuration. Core maze gameplay, local multiplayer, AI matches, daily challenges, tournaments, replays, and settings work offline without requiring an internet connection."]
	},
	{
		heading: "5. Player Feedback Emails",
		paragraphs: ["If you tap \"Send Feedback\" in Settings, the app opens your own email client with an editable draft addressed to devnarayansah88@gmail.com. It may pre-fill your optional display name and the game version. MAZE MASTER never sends feedback automatically or attaches hidden telemetry."]
	},
	{
		heading: "6. Consent & Your Privacy Choices",
		paragraphs: ["In regions where consent is required (including the EEA, UK, and Switzerland), the Google UMP SDK may present a consent prompt before ad requests are made. When production ads are enabled, ad requests are blocked unless consent status allows them."],
		bullets: [
			"In-app Privacy Options: When required by the Google UMP SDK on Android, a \"Privacy Options\" button appears in Settings so you can review or update your advertising consent choices at any time.",
			"Android Advertising ID: You can reset or delete your Advertising ID in your Android device Settings under Privacy / Ads.",
			"Local Data Deletion: You can remove all locally saved profile, settings, replay, and tournament data by clearing the app storage in Android Settings or uninstalling the app."
		]
	},
	{
		heading: "7. Data Retention & Third-Party Policies",
		paragraphs: ["Local game data remains on your device until you clear app storage or uninstall MAZE MASTER. Any data collected or processed by Google Mobile Ads / UMP is handled and retained under Google’s own privacy policies and terms (https://policies.google.com/privacy and https://policies.google.com/technologies/ads)."]
	},
	{
		heading: "8. Children’s Privacy",
		paragraphs: ["MAZE MASTER is not directed to children under 13 (or the applicable age of digital consent in your jurisdiction) for personalized advertising. If you believe a child has provided personal information through feedback email, please contact us to request deletion."]
	},
	{
		heading: "9. Changes & Contact",
		paragraphs: [`This policy may be updated when app features or SDKs change. The latest update date is ${LEGAL_LAST_UPDATED}.`, `For privacy questions or requests, contact: ${LEGAL_CONTACT_EMAIL}.`]
	}
];
var TERMS_OF_SERVICE_SECTIONS = [
	{
		heading: "1. Acceptance of Terms",
		paragraphs: ["By downloading, installing, or playing MAZE MASTER (\"the Game\"), you agree to these Terms of Service. If you do not agree, do not install or use the Game."]
	},
	{
		heading: "2. License & Intellectual Property",
		paragraphs: ["You are granted a limited, non-exclusive, non-transferable, revocable license to play MAZE MASTER for personal, non-commercial entertainment on compatible devices.", "The MAZE MASTER name, logo, source code, procedural visuals, procedural audio, and interface design remain the property of the developer, except for third-party open-source libraries, icons, and SDKs which remain the property of their respective owners under their applicable licenses."]
	},
	{
		heading: "3. Acceptable Use",
		paragraphs: ["When using MAZE MASTER, you agree not to:"],
		bullets: [
			"Modify, tamper with, or bypass game integrity or rewarded-ad verification mechanisms.",
			"Attempt to interfere with advertisement delivery or generate invalid ad impressions or clicks.",
			"Use the Game for any unlawful purpose or redistribute modified copies without permission.",
			"Send unlawful, abusive, or malicious content through the feedback contact address."
		]
	},
	{
		heading: "4. Virtual Items, Progress & Advertisements",
		paragraphs: ["XP, levels, coins, streaks, and achievements earned inside MAZE MASTER are local, non-monetary game progression values. They have no real-world cash value, cannot be sold or exchanged, and cannot be transferred between devices.", "The Android version may display voluntary rewarded video ads (to unlock a single Smart Hint) and occasional post-match interstitial ads when enabled and available. Ad availability depends on network conditions, consent status, and third-party ad providers."]
	},
	{
		heading: "5. Local Data & Device Storage",
		paragraphs: ["MAZE MASTER stores your profile, settings, replays, and active tournament locally on your device without developer-managed cloud accounts. Clearing app storage, resetting your browser/device, or uninstalling the Game may permanently remove your local progress."]
	},
	{
		heading: "6. Disclaimers & Limitation of Liability",
		paragraphs: ["MAZE MASTER is provided on an \"AS IS\" and \"AS AVAILABLE\" basis without warranties of any kind, whether express or implied, including uninterrupted availability, error-free operation, or continuous advertisement availability.", "To the maximum extent permitted by applicable law, the developer shall not be liable for indirect, incidental, special, consequential, or data-loss damages arising from use of or inability to use the Game."]
	},
	{
		heading: "7. Updates & Termination",
		paragraphs: ["The developer may update, modify, or discontinue features of the Game or update these Terms from time to time. Continued use after updates constitutes acceptance of the revised Terms."]
	},
	{
		heading: "8. Contact Information",
		paragraphs: [`Last updated: ${LEGAL_LAST_UPDATED}.`, `Questions about these Terms may be sent to: ${LEGAL_CONTACT_EMAIL}.`]
	}
];
// node_modules/@capacitor-community/admob/dist/esm/native-ads/native-ad-template.enum.js
/**
* Layouts rendered by the native Google Mobile Ads SDK.
*
* The dimensions of a native ad slot must remain stable while it is used by a
* virtual scroller. `small` is intended for compact rows, while `medium`
* includes a larger media area.
*/
var NativeAdTemplate;
(function(NativeAdTemplate) {
	NativeAdTemplate["Small"] = "small";
	NativeAdTemplate["Medium"] = "medium";
})(NativeAdTemplate || (NativeAdTemplate = {}));
// node_modules/@capacitor-community/admob/dist/esm/definitions.js
var MaxAdContentRating;
(function(MaxAdContentRating) {
	/**
	* Content suitable for general audiences, including families.
	*/
	MaxAdContentRating["General"] = "General";
	/**
	* Content suitable for most audiences with parental guidance.
	*/
	MaxAdContentRating["ParentalGuidance"] = "ParentalGuidance";
	/**
	* Content suitable for teen and older audiences.
	*/
	MaxAdContentRating["Teen"] = "Teen";
	/**
	* Content suitable only for mature audiences.
	*/
	MaxAdContentRating["MatureAudience"] = "MatureAudience";
})(MaxAdContentRating || (MaxAdContentRating = {}));
// node_modules/@capacitor-community/admob/dist/esm/banner/banner-ad-plugin-events.enum.js
var BannerAdPluginEvents;
(function(BannerAdPluginEvents) {
	/**
	* Emits when the displayed banner size changes.
	*/
	BannerAdPluginEvents["SizeChanged"] = "bannerAdSizeChanged";
	/**
	* Emits when a banner ad has loaded.
	*/
	BannerAdPluginEvents["Loaded"] = "bannerAdLoaded";
	/**
	* Emits when a banner ad fails to load.
	*/
	BannerAdPluginEvents["FailedToLoad"] = "bannerAdFailedToLoad";
	/**
	* Emits when a banner opens an overlay after the user taps it.
	*/
	BannerAdPluginEvents["Opened"] = "bannerAdOpened";
	/**
	* Emits when the banner overlay is closed.
	*/
	BannerAdPluginEvents["Closed"] = "bannerAdClosed";
	/**
	* Emits when an impression is recorded for the banner ad.
	*/
	BannerAdPluginEvents["AdImpression"] = "bannerAdImpression";
	/**
	* Emits impression-level ad revenue data when a paid event is recorded.
	*/
	BannerAdPluginEvents["AdPaid"] = "bannerAdPaid";
})(BannerAdPluginEvents || (BannerAdPluginEvents = {}));
// node_modules/@capacitor-community/admob/dist/esm/banner/banner-ad-position.enum.js
/**
* @see https://developer.android.com/reference/android/widget/LinearLayout#attr_android:gravity
*/
var BannerAdPosition;
(function(BannerAdPosition) {
	/**
	* Positions the banner at the top center of the screen.
	*/
	BannerAdPosition["TOP_CENTER"] = "TOP_CENTER";
	/**
	* Positions the banner at the center of the screen.
	*/
	BannerAdPosition["CENTER"] = "CENTER";
	/**
	* Positions the banner at the bottom center of the screen.
	*/
	BannerAdPosition["BOTTOM_CENTER"] = "BOTTOM_CENTER";
})(BannerAdPosition || (BannerAdPosition = {}));
// node_modules/@capacitor-community/admob/dist/esm/banner/banner-ad-size.enum.js
/**
*  For more information:
*  https://developers.google.com/admob/ios/banner#banner_sizes
*  https://developers.google.com/android/reference/com/google/android/gms/ads/AdSize
*
* */
var BannerAdSize;
(function(BannerAdSize) {
	/**
	* Mobile Marketing Association (MMA)
	* banner ad size (320x50 density-independent pixels).
	*/
	BannerAdSize["BANNER"] = "BANNER";
	/**
	* Interactive Advertising Bureau (IAB)
	* full banner ad size (468x60 density-independent pixels).
	*/
	BannerAdSize["FULL_BANNER"] = "FULL_BANNER";
	/**
	* Large banner ad size (320x100 density-independent pixels).
	*/
	BannerAdSize["LARGE_BANNER"] = "LARGE_BANNER";
	/**
	* Interactive Advertising Bureau (IAB)
	* medium rectangle ad size (300x250 density-independent pixels).
	*/
	BannerAdSize["MEDIUM_RECTANGLE"] = "MEDIUM_RECTANGLE";
	/**
	* Interactive Advertising Bureau (IAB)
	* leaderboard ad size (728x90 density-independent pixels).
	*/
	BannerAdSize["LEADERBOARD"] = "LEADERBOARD";
	/**
	* A dynamically sized banner that is full-width and auto-height.
	*/
	BannerAdSize["ADAPTIVE_BANNER"] = "ADAPTIVE_BANNER";
	/**
	* A legacy smart banner sized to the screen width.
	* Retained for compatibility; use `ADAPTIVE_BANNER` for new integrations.
	*
	* @deprecated Use `ADAPTIVE_BANNER` instead.
	*/
	BannerAdSize["SMART_BANNER"] = "SMART_BANNER";
})(BannerAdSize || (BannerAdSize = {}));
// node_modules/@capacitor-community/admob/dist/esm/interstitial/interstitial-ad-plugin-events.enum.js
var InterstitialAdPluginEvents;
(function(InterstitialAdPluginEvents) {
	/**
	* Emits when an interstitial ad has loaded and is ready to show.
	*/
	InterstitialAdPluginEvents["Loaded"] = "interstitialAdLoaded";
	/**
	* Emits when an interstitial ad fails to load.
	*/
	InterstitialAdPluginEvents["FailedToLoad"] = "interstitialAdFailedToLoad";
	/**
	* Emits when an interstitial ad is shown.
	*/
	InterstitialAdPluginEvents["Showed"] = "interstitialAdShowed";
	/**
	* Emits when a loaded interstitial ad fails to show.
	*/
	InterstitialAdPluginEvents["FailedToShow"] = "interstitialAdFailedToShow";
	/**
	* Emits when an interstitial ad is dismissed.
	*/
	InterstitialAdPluginEvents["Dismissed"] = "interstitialAdDismissed";
	/**
	* Emits impression-level ad revenue data when a paid event is recorded.
	*/
	InterstitialAdPluginEvents["AdImpression"] = "interstitialAdImpression";
})(InterstitialAdPluginEvents || (InterstitialAdPluginEvents = {}));
// node_modules/@capacitor-community/admob/dist/esm/reward-interstitial/reward-interstitial-ad-plugin-events.enum.js
var RewardInterstitialAdPluginEvents;
(function(RewardInterstitialAdPluginEvents) {
	/**
	* Emits when a rewarded interstitial ad has loaded and is ready to show.
	*/
	RewardInterstitialAdPluginEvents["Loaded"] = "onRewardedInterstitialAdLoaded";
	/**
	* Emits when a rewarded interstitial ad fails to load.
	*/
	RewardInterstitialAdPluginEvents["FailedToLoad"] = "onRewardedInterstitialAdFailedToLoad";
	/**
	* Emits when a rewarded interstitial ad is shown.
	*/
	RewardInterstitialAdPluginEvents["Showed"] = "onRewardedInterstitialAdShowed";
	/**
	* Emits when a loaded rewarded interstitial ad fails to show.
	*/
	RewardInterstitialAdPluginEvents["FailedToShow"] = "onRewardedInterstitialAdFailedToShow";
	/**
	* Emits when a rewarded interstitial ad is dismissed.
	*
	* This event does not indicate whether the user earned a reward. Listen for
	* `Rewarded` separately before granting the reward.
	*/
	RewardInterstitialAdPluginEvents["Dismissed"] = "onRewardedInterstitialAdDismissed";
	/**
	* Emits when the user earns the advertised reward.
	*/
	RewardInterstitialAdPluginEvents["Rewarded"] = "onRewardedInterstitialAdReward";
	/**
	* Emits impression-level ad revenue data when a paid event is recorded.
	*/
	RewardInterstitialAdPluginEvents["AdImpression"] = "onRewardedInterstitialAdImpression";
})(RewardInterstitialAdPluginEvents || (RewardInterstitialAdPluginEvents = {}));
// node_modules/@capacitor-community/admob/dist/esm/reward/reward-ad-plugin-events.enum.js
var RewardAdPluginEvents;
(function(RewardAdPluginEvents) {
	/**
	* Emits when the SDK records a click on a rewarded ad.
	*/
	RewardAdPluginEvents["adClicked"] = "onRewardedVideoAdClicked";
	/**
	* Emits when a rewarded ad has loaded and is ready to show.
	*/
	RewardAdPluginEvents["Loaded"] = "onRewardedVideoAdLoaded";
	/**
	* Emits when a rewarded ad fails to load.
	*/
	RewardAdPluginEvents["FailedToLoad"] = "onRewardedVideoAdFailedToLoad";
	/**
	* Emits when a rewarded ad is shown.
	*/
	RewardAdPluginEvents["Showed"] = "onRewardedVideoAdShowed";
	/**
	* Emits when a loaded rewarded ad fails to show.
	*/
	RewardAdPluginEvents["FailedToShow"] = "onRewardedVideoAdFailedToShow";
	/**
	* Emits when a rewarded ad is dismissed.
	*
	* This event does not indicate whether the user earned a reward. Listen for
	* `Rewarded` separately before granting the reward.
	*/
	RewardAdPluginEvents["Dismissed"] = "onRewardedVideoAdDismissed";
	/**
	* Emits when the user earns the advertised reward.
	*/
	RewardAdPluginEvents["Rewarded"] = "onRewardedVideoAdReward";
	/**
	* Emits impression-level ad revenue data when a paid event is recorded.
	*/
	RewardAdPluginEvents["AdImpression"] = "onRewardedVideoAdImpression";
})(RewardAdPluginEvents || (RewardAdPluginEvents = {}));
// node_modules/@capacitor-community/admob/dist/esm/consent/consent-status.enum.js
/**
*  For more information:
*  https://developers.google.com/admob/unity/reference/namespace/google-mobile-ads/ump/api#consentstatus
*
* */
var AdmobConsentStatus;
(function(AdmobConsentStatus) {
	/**
	* User consent not required.
	*/
	AdmobConsentStatus["NOT_REQUIRED"] = "NOT_REQUIRED";
	/**
	* User consent already obtained.
	*/
	AdmobConsentStatus["OBTAINED"] = "OBTAINED";
	/**
	* User consent required but not yet obtained.
	*/
	AdmobConsentStatus["REQUIRED"] = "REQUIRED";
	/**
	* Unknown consent status, AdsConsent.requestInfoUpdate needs to be called to update it.
	*/
	AdmobConsentStatus["UNKNOWN"] = "UNKNOWN";
})(AdmobConsentStatus || (AdmobConsentStatus = {}));
// node_modules/@capacitor-community/admob/dist/esm/consent/consent-debug-geography.enum.js
/**
*  For more information:
*  https://developers.google.com/admob/unity/reference/namespace/google-mobile-ads/ump/api#debuggeography
*
* */
var AdmobConsentDebugGeography;
(function(AdmobConsentDebugGeography) {
	/**
	* Debug geography disabled.
	*/
	AdmobConsentDebugGeography[AdmobConsentDebugGeography["DISABLED"] = 0] = "DISABLED";
	/**
	* Geography appears as in EEA for debug devices.
	*/
	AdmobConsentDebugGeography[AdmobConsentDebugGeography["EEA"] = 1] = "EEA";
	/**
	* Geography appears as not in EEA for debug devices.
	* @deprecated
	*/
	AdmobConsentDebugGeography[AdmobConsentDebugGeography["NOT_EEA"] = 2] = "NOT_EEA";
	/**
	* Geography appears as in regulated US state for debug devices.
	*/
	AdmobConsentDebugGeography[AdmobConsentDebugGeography["US"] = 3] = "US";
	/**
	* Geography appears as OTHER state for debug devices.
	*/
	AdmobConsentDebugGeography[AdmobConsentDebugGeography["OTHER"] = 4] = "OTHER";
})(AdmobConsentDebugGeography || (AdmobConsentDebugGeography = {}));
// node_modules/@capacitor-community/admob/dist/esm/shared/ad-mob-revenue-data.interface.js
/**
* The precision of an impression-level ad value.
*/
var AdValuePrecision;
(function(AdValuePrecision) {
	/**
	* The ad value precision is unknown.
	*/
	AdValuePrecision[AdValuePrecision["Unknown"] = 0] = "Unknown";
	/**
	* The ad value is estimated from aggregated data.
	*/
	AdValuePrecision[AdValuePrecision["Estimated"] = 1] = "Estimated";
	/**
	* The ad value was provided by the publisher.
	*/
	AdValuePrecision[AdValuePrecision["PublisherProvided"] = 2] = "PublisherProvided";
	/**
	* The ad value is the precise value paid for this ad.
	*/
	AdValuePrecision[AdValuePrecision["Precise"] = 3] = "Precise";
})(AdValuePrecision || (AdValuePrecision = {}));
// node_modules/@capacitor-community/admob/dist/esm/app-open/app-open-ad-plugin-events.enum.js
var AppOpenAdPluginEvents;
(function(AppOpenAdPluginEvents) {
	/**
	* Emits when an App Open ad has loaded.
	*/
	AppOpenAdPluginEvents["Loaded"] = "appOpenAdLoaded";
	/**
	* Emits when an App Open ad fails to load.
	*/
	AppOpenAdPluginEvents["FailedToLoad"] = "appOpenAdFailedToLoad";
	/**
	* Emits when an App Open ad is shown.
	*/
	AppOpenAdPluginEvents["Opened"] = "appOpenAdOpened";
	/**
	* Emits when an App Open ad is dismissed.
	*/
	AppOpenAdPluginEvents["Closed"] = "appOpenAdClosed";
	/**
	* Emits when a loaded App Open ad fails to show.
	*/
	AppOpenAdPluginEvents["FailedToShow"] = "appOpenAdFailedToShow";
	/**
	* Emits impression-level ad revenue data when a paid event is recorded.
	*/
	AppOpenAdPluginEvents["AdImpression"] = "appOpenAdImpression";
})(AppOpenAdPluginEvents || (AppOpenAdPluginEvents = {}));
// node_modules/@capacitor-community/admob/dist/esm/native-ads/native-ad-plugin-events.enum.js
var NativeAdPluginEvents;
(function(NativeAdPluginEvents) {
	NativeAdPluginEvents["Loaded"] = "nativeAdLoaded";
	NativeAdPluginEvents["FailedToLoad"] = "nativeAdFailedToLoad";
	NativeAdPluginEvents["Clicked"] = "nativeAdClicked";
	NativeAdPluginEvents["AdImpression"] = "nativeAdImpression";
	NativeAdPluginEvents["Opened"] = "nativeAdOpened";
	NativeAdPluginEvents["Closed"] = "nativeAdClosed";
	NativeAdPluginEvents["AdPaid"] = "nativeAdPaid";
})(NativeAdPluginEvents || (NativeAdPluginEvents = {}));
var AdMob = registerPlugin("AdMob", { web: () => __vitePreloadThunk(() => import("./web-lxuxni3x.js").then((m) => () => new m.AdMobWeb()), []) });
// src/ads/admobConfig.ts
/**
* AdMob configuration for MAZE MASTER (Android).
*
* Production Ad Unit IDs are kept separate from Google's official test Ad Unit IDs.
* Test ad units are ALWAYS used by default. Live production requests require BOTH:
*   1. VITE_ADMOB_USE_PROD_ADS === 'true'
*   2. VITE_ADMOB_APP_APPROVED === 'true' (set only after AdMob App Readiness is "Ready")
*
* While AdMob App Readiness is "Requires Review", keep both flags "false".
*/
var ADMOB_APP_ID = "ca-app-pub-5664833590189065~1961000530";
var PRODUCTION_AD_UNITS = {
	rewarded: "ca-app-pub-5664833590189065/3399727795",
	interstitial: "ca-app-pub-5664833590189065/7426602716"
};
var TEST_AD_UNITS = {
	rewarded: "ca-app-pub-3940256099942544/5224354917",
	interstitial: "ca-app-pub-3940256099942544/1033173712"
};
var ADMOB_APP_ID_REGEX = /^ca-app-pub-(\d{16})~(\d{10})$/;
var ADMOB_AD_UNIT_ID_REGEX = /^ca-app-pub-(\d{16})\/(\d{10})$/;
function resolveAdMobConfig(useProdFlag, appApprovedFlag) {
	const useProdFlagRequested = useProdFlag === "true";
	const appApproved = appApprovedFlag === "true";
	const useProductionAds = useProdFlagRequested && appApproved;
	const units = useProductionAds ? PRODUCTION_AD_UNITS : TEST_AD_UNITS;
	return {
		appId: ADMOB_APP_ID,
		mode: useProductionAds ? "production" : "test",
		appReadiness: appApproved ? "approved" : "requires_review",
		useProdFlagRequested,
		appApproved,
		useProductionAds,
		isTesting: !useProductionAds,
		rewardedAdId: units.rewarded,
		interstitialAdId: units.interstitial
	};
}
/**
* Validates AdMob App ID and Ad Unit ID formats, publisher prefix consistency,
* and test-vs-production mode isolation.
*/
function validateAdMobConfig(config) {
	const errors = [];
	const warnings = [];
	const appMatch = ADMOB_APP_ID_REGEX.exec(config.appId);
	if (!appMatch) errors.push(`Invalid AdMob App ID format: "${config.appId}"`);
	const rewardedMatch = ADMOB_AD_UNIT_ID_REGEX.exec(config.rewardedAdId);
	if (!rewardedMatch) errors.push(`Invalid Rewarded Ad Unit ID format: "${config.rewardedAdId}"`);
	const interstitialMatch = ADMOB_AD_UNIT_ID_REGEX.exec(config.interstitialAdId);
	if (!interstitialMatch) errors.push(`Invalid Interstitial Ad Unit ID format: "${config.interstitialAdId}"`);
	const appPub = appMatch?.[1];
	const rewardedPub = rewardedMatch?.[1];
	const interstitialPub = interstitialMatch?.[1];
	if (config.mode === "production") {
		if (!config.useProdFlagRequested || !config.appApproved || !config.useProductionAds || config.isTesting) errors.push("Production mode requires both VITE_ADMOB_USE_PROD_ADS=\"true\" and VITE_ADMOB_APP_APPROVED=\"true\"");
		if (appPub === "3940256099942544") errors.push("Production mode cannot use Google test publisher ID as App ID");
		if (rewardedPub === "3940256099942544") errors.push("Production mode cannot use Google test Rewarded Ad Unit ID");
		if (interstitialPub === "3940256099942544") errors.push("Production mode cannot use Google test Interstitial Ad Unit ID");
		if (appPub && rewardedPub && rewardedPub !== appPub) errors.push(`Rewarded Ad Unit publisher (${rewardedPub}) does not match App ID publisher (${appPub})`);
		if (appPub && interstitialPub && interstitialPub !== appPub) errors.push(`Interstitial Ad Unit publisher (${interstitialPub}) does not match App ID publisher (${appPub})`);
	} else {
		if (config.useProductionAds || !config.isTesting) errors.push("Test mode must have useProductionAds=false and isTesting=true");
		if (rewardedPub && rewardedPub !== "3940256099942544") errors.push("Test mode must use Google official test Rewarded Ad Unit ID");
		if (interstitialPub && interstitialPub !== "3940256099942544") errors.push("Test mode must use Google official test Interstitial Ad Unit ID");
		if (config.useProdFlagRequested && !config.appApproved) warnings.push("VITE_ADMOB_USE_PROD_ADS=\"true\" ignored because VITE_ADMOB_APP_APPROVED is not \"true\" (App Readiness: Requires Review). Falling back to Google Test Ads.");
	}
	return {
		valid: errors.length === 0,
		errors,
		warnings
	};
}
/**
* Reasonable frequency limits for natural-break interstitial ads:
* - Never show on the player's very first completed match (shows starting match 2).
* - Show at most once every 2 completed matches thereafter.
* - Enforce at least a 90-second cooldown between interstitial displays.
*/
var INTERSTITIAL_POLICY = {
	minMatchesBetweenAds: 2,
	minCooldownMs: 9e4
};
function createInitialInterstitialState() {
	return {
		completedMatchesSinceLastAd: 0,
		lastInterstitialShownAtMs: null
	};
}
function evaluateInterstitialEligibility(state, nowMs, policy = INTERSTITIAL_POLICY) {
	const nextMatches = state.completedMatchesSinceLastAd + 1;
	const enoughMatches = nextMatches >= policy.minMatchesBetweenAds;
	const cooldownElapsed = state.lastInterstitialShownAtMs === null || nowMs - state.lastInterstitialShownAtMs >= policy.minCooldownMs;
	return {
		eligible: enoughMatches && cooldownElapsed,
		nextStateOnSkip: {
			completedMatchesSinceLastAd: nextMatches,
			lastInterstitialShownAtMs: state.lastInterstitialShownAtMs
		}
	};
}
function recordInterstitialShown(nowMs) {
	return {
		completedMatchesSinceLastAd: 0,
		lastInterstitialShownAtMs: nowMs
	};
}
/**
* Decides whether ad requests may proceed after UMP consent evaluation.
* - Production builds ALWAYS require UMP canRequestAds === true and never force npa.
* - When consent is granted, npa is left undefined so Google Mobile Ads follows
*   the player's stored UMP/TCF consent signals directly.
* - Test/development builds (isTesting === true, using Google's official
*   test ad unit IDs) fall back to non-personalized test ads (npa: true)
*   only when UMP errored or no consent form is configured/available yet.
*/
function evaluateAdRequestPermission(input) {
	if (input.canRequestAds) return {
		allowAdRequests: true,
		npa: void 0,
		reason: "consent_granted"
	};
	if (input.isTesting && input.consentError) return {
		allowAdRequests: true,
		npa: true,
		reason: "test_fallback_ump_error"
	};
	if (input.isTesting && !input.isConsentFormAvailable) return {
		allowAdRequests: true,
		npa: true,
		reason: "test_fallback_no_form"
	};
	return {
		allowAdRequests: false,
		npa: void 0,
		reason: "blocked_by_consent"
	};
}
// src/ads/admobService.ts
var LOG_PREFIX = "[MAZE_MASTER][AdMob]";
function getBuildAdMobConfig() {
	const env = typeof import.meta !== "undefined" && {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": false,
		"VITE_ADMOB_APP_APPROVED": "false",
		"VITE_ADMOB_USE_PROD_ADS": "false"
	} ? {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": false,
		"VITE_ADMOB_APP_APPROVED": "false",
		"VITE_ADMOB_USE_PROD_ADS": "false"
	} : void 0;
	return resolveAdMobConfig(env ? env.VITE_ADMOB_USE_PROD_ADS : void 0, env ? env.VITE_ADMOB_APP_APPROVED : void 0);
}
function extractErrorDetail(err) {
	if (err && typeof err === "object") {
		const rec = err;
		return {
			code: rec.code !== void 0 && rec.code !== null ? String(rec.code) : "UNKNOWN",
			message: typeof rec.message === "string" && rec.message.length > 0 ? rec.message : typeof rec.errorMessage === "string" && rec.errorMessage.length > 0 ? rec.errorMessage : String(err)
		};
	}
	return {
		code: "UNKNOWN",
		message: String(err ?? "Unknown error")
	};
}
function isAndroidNative() {
	try {
		return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
	} catch {
		return false;
	}
}
var MazeMasterAdMobService = class {
	constructor() {
		this.config = getBuildAdMobConfig();
		this.validation = validateAdMobConfig(this.config);
		this.modeLabel = this.config.mode === "production" ? "PRODUCTION" : "TEST";
		this.initPromise = null;
		this.initialized = false;
		this.consentChecked = false;
		this.consentStatus = null;
		this.isConsentFormAvailable = null;
		this.privacyOptionsStatus = "UNKNOWN";
		this.privacyOptionsListeners = /* @__PURE__ */ new Set();
		this.canRequestAds = false;
		this.consentReason = null;
		this.requestNpa = void 0;
		this.rewardedLoaded = false;
		this.rewardedLoadingPromise = null;
		this.interstitialLoaded = false;
		this.interstitialLoadingPromise = null;
		this.adShowing = false;
		this.diagnosticListenersRegistered = false;
		this.lastError = null;
		this.interstitialState = createInitialInterstitialState();
	}
	setPrivacyOptionsStatus(next) {
		const normalized = next === "REQUIRED" ? "REQUIRED" : next === "NOT_REQUIRED" ? "NOT_REQUIRED" : "UNKNOWN";
		if (normalized === this.privacyOptionsStatus) return;
		this.privacyOptionsStatus = normalized;
		for (const listener of this.privacyOptionsListeners) listener(normalized);
	}
	getPrivacyOptionsStatus() {
		return this.privacyOptionsStatus;
	}
	isPrivacyOptionsRequired() {
		return isAndroidNative() && this.privacyOptionsStatus === "REQUIRED";
	}
	onPrivacyOptionsStatusChange(listener) {
		this.privacyOptionsListeners.add(listener);
		return () => {
			this.privacyOptionsListeners.delete(listener);
		};
	}
	logInfo(message, data) {
		if (data) console.info(`${LOG_PREFIX} ${message}`, JSON.stringify(data));
		else console.info(`${LOG_PREFIX} ${message}`);
	}
	logWarn(message, data) {
		if (data) console.warn(`${LOG_PREFIX} ${message}`, JSON.stringify(data));
		else console.warn(`${LOG_PREFIX} ${message}`);
	}
	recordError(stage, err) {
		const detail = extractErrorDetail(err);
		this.lastError = {
			stage,
			code: detail.code,
			message: detail.message,
			atMs: Date.now()
		};
		console.error(`${LOG_PREFIX} ERROR [${stage}] code=${detail.code} message=${detail.message}`);
		return detail;
	}
	getDiagnostics() {
		let platform = "unknown";
		try {
			platform = Capacitor.getPlatform();
		} catch {
			platform = "unknown";
		}
		return {
			platform,
			isNativeAndroid: isAndroidNative(),
			mode: this.modeLabel,
			appReadiness: this.config.appReadiness,
			useProdFlagRequested: this.config.useProdFlagRequested,
			appApproved: this.config.appApproved,
			configValid: this.validation.valid,
			configErrors: [...this.validation.errors],
			configWarnings: [...this.validation.warnings],
			isTesting: this.config.isTesting,
			rewardedAdId: this.config.rewardedAdId,
			interstitialAdId: this.config.interstitialAdId,
			initialized: this.initialized,
			consentChecked: this.consentChecked,
			consentStatus: this.consentStatus,
			isConsentFormAvailable: this.isConsentFormAvailable,
			privacyOptionsRequirementStatus: this.privacyOptionsStatus,
			canRequestAds: this.canRequestAds,
			consentReason: this.consentReason,
			requestNpa: this.requestNpa,
			rewardedLoaded: this.rewardedLoaded,
			interstitialLoaded: this.interstitialLoaded,
			lastError: this.lastError
		};
	}
	async registerDiagnosticListeners() {
		if (this.diagnosticListenersRegistered || !isAndroidNative()) return;
		this.diagnosticListenersRegistered = true;
		try {
			await AdMob.addListener(RewardAdPluginEvents.Loaded, (info) => {
				this.logInfo("Rewarded event: Loaded", { adUnitId: info?.adUnitId });
			});
			await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (error) => {
				this.recordError("rewarded_load", error);
			});
			await AdMob.addListener(RewardAdPluginEvents.Showed, () => {
				this.logInfo("Rewarded event: Showed");
			});
			await AdMob.addListener(InterstitialAdPluginEvents.Loaded, (info) => {
				this.logInfo("Interstitial event: Loaded", { adUnitId: info?.adUnitId });
			});
			await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error) => {
				this.recordError("interstitial_load", error);
			});
			await AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
				this.logInfo("Interstitial event: Showed");
			});
		} catch (err) {
			this.diagnosticListenersRegistered = false;
			this.logWarn("Could not register diagnostic listeners", extractErrorDetail(err));
		}
	}
	/**
	* Safely initializes the Google Mobile Ads SDK and evaluates UMP consent
	* before requesting ads. Retries cleanly on future calls if a previous
	* attempt failed (never permanently caches a failed initPromise).
	*/
	initialize() {
		if (!isAndroidNative()) return Promise.resolve(false);
		if (this.initialized && this.canRequestAds) return Promise.resolve(true);
		if (this.initPromise) return this.initPromise;
		const attempt = (async () => {
			try {
				this.logInfo(`Initializing AdMob [${this.modeLabel} MODE]`, {
					mode: this.modeLabel,
					appReadiness: this.config.appReadiness,
					useProdFlagRequested: this.config.useProdFlagRequested,
					appApproved: this.config.appApproved,
					isTesting: this.config.isTesting,
					rewardedAdId: this.config.rewardedAdId,
					interstitialAdId: this.config.interstitialAdId,
					configValid: this.validation.valid
				});
				for (const warning of this.validation.warnings) this.logWarn(warning);
				if (!this.validation.valid) {
					this.recordError("config", {
						code: "INVALID_CONFIG",
						message: this.validation.errors.join("; ")
					});
					return false;
				}
				await this.registerDiagnosticListeners();
				if (!this.initialized) try {
					await AdMob.initialize({ initializeForTesting: this.config.isTesting });
					this.initialized = true;
					this.logInfo("AdMob SDK initialized successfully");
				} catch (err) {
					this.recordError("init", err);
					return false;
				}
				let umpCanRequest = false;
				let formAvailable = false;
				let consentError = false;
				try {
					let consentInfo = await AdMob.requestConsentInfo();
					formAvailable = Boolean(consentInfo.isConsentFormAvailable);
					this.consentStatus = String(consentInfo.status);
					this.isConsentFormAvailable = formAvailable;
					this.setPrivacyOptionsStatus(consentInfo.privacyOptionsRequirementStatus);
					this.logInfo("UMP requestConsentInfo result", {
						status: consentInfo.status,
						isConsentFormAvailable: consentInfo.isConsentFormAvailable,
						canRequestAds: consentInfo.canRequestAds,
						privacyOptionsRequirementStatus: consentInfo.privacyOptionsRequirementStatus
					});
					if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
						this.logInfo("Showing UMP consent form");
						consentInfo = await AdMob.showConsentForm();
						this.consentStatus = String(consentInfo.status);
						this.setPrivacyOptionsStatus(consentInfo.privacyOptionsRequirementStatus);
						this.logInfo("UMP consent form result", {
							status: consentInfo.status,
							canRequestAds: consentInfo.canRequestAds,
							privacyOptionsRequirementStatus: consentInfo.privacyOptionsRequirementStatus
						});
					}
					umpCanRequest = Boolean(consentInfo.canRequestAds);
					this.consentChecked = true;
				} catch (err) {
					consentError = true;
					this.consentChecked = true;
					this.recordError("consent", err);
				}
				const gate = evaluateAdRequestPermission({
					isTesting: this.config.isTesting,
					canRequestAds: umpCanRequest,
					isConsentFormAvailable: formAvailable,
					consentError
				});
				this.canRequestAds = gate.allowAdRequests;
				this.requestNpa = this.config.isTesting ? gate.npa : void 0;
				this.consentReason = gate.reason;
				this.logInfo(`Ad request permission evaluated [${this.modeLabel} MODE]`, {
					mode: this.modeLabel,
					appReadiness: this.config.appReadiness,
					allowAdRequests: gate.allowAdRequests,
					npa: this.requestNpa,
					reason: gate.reason
				});
				if (!this.canRequestAds) return false;
				this.preloadRewarded();
				this.preloadInterstitial();
				return true;
			} finally {
				if (!this.initialized || !this.canRequestAds) this.initPromise = null;
			}
		})();
		this.initPromise = attempt;
		return attempt;
	}
	/**
	* Opens Google's UMP Privacy Options form so players can review or change
	* their ad consent choices when required by the SDK. Never reports fake success.
	*/
	async showPrivacyOptionsForm() {
		if (!isAndroidNative()) return {
			ok: false,
			errorMessage: "Privacy options are only available in the Android app."
		};
		try {
			if (!this.initialized) await this.initialize();
			this.logInfo(`Showing UMP privacy options form [${this.modeLabel} MODE]`);
			await AdMob.showPrivacyOptionsForm();
			const consentInfo = await AdMob.requestConsentInfo();
			const formAvailable = Boolean(consentInfo.isConsentFormAvailable);
			this.consentStatus = String(consentInfo.status);
			this.isConsentFormAvailable = formAvailable;
			this.setPrivacyOptionsStatus(consentInfo.privacyOptionsRequirementStatus);
			const gate = evaluateAdRequestPermission({
				isTesting: this.config.isTesting,
				canRequestAds: Boolean(consentInfo.canRequestAds),
				isConsentFormAvailable: formAvailable,
				consentError: false
			});
			this.canRequestAds = gate.allowAdRequests;
			this.requestNpa = this.config.isTesting ? gate.npa : void 0;
			this.consentReason = gate.reason;
			this.logInfo(`UMP privacy options updated [${this.modeLabel} MODE]`, {
				status: consentInfo.status,
				canRequestAds: consentInfo.canRequestAds,
				privacyOptionsRequirementStatus: consentInfo.privacyOptionsRequirementStatus,
				allowAdRequests: gate.allowAdRequests,
				reason: gate.reason
			});
			if (this.canRequestAds) {
				this.preloadRewarded();
				this.preloadInterstitial();
			} else {
				this.rewardedLoaded = false;
				this.interstitialLoaded = false;
			}
			return { ok: true };
		} catch (err) {
			return {
				ok: false,
				errorMessage: this.recordError("consent", err).message || "Unable to open privacy options right now."
			};
		}
	}
	preloadRewarded() {
		if (!isAndroidNative() || !this.initialized || !this.canRequestAds) return Promise.resolve(false);
		if (this.rewardedLoaded) return Promise.resolve(true);
		if (this.rewardedLoadingPromise) return this.rewardedLoadingPromise;
		const loadTask = (async () => {
			const shouldForceNpa = this.config.isTesting && this.requestNpa === true;
			this.logInfo(`Loading Rewarded Ad [${this.modeLabel} MODE]`, {
				mode: this.modeLabel,
				appReadiness: this.config.appReadiness,
				adId: this.config.rewardedAdId,
				isTesting: this.config.isTesting,
				...shouldForceNpa ? { npa: true } : {}
			});
			try {
				const info = await AdMob.prepareRewardVideoAd({
					adId: this.config.rewardedAdId,
					isTesting: this.config.isTesting,
					...shouldForceNpa ? { npa: true } : {},
					immersiveMode: true
				});
				this.rewardedLoaded = true;
				this.logInfo("Rewarded Ad ready", { adUnitId: info?.adUnitId });
				return true;
			} catch (err) {
				this.rewardedLoaded = false;
				this.recordError("rewarded_load", err);
				return false;
			} finally {
				this.rewardedLoadingPromise = null;
			}
		})();
		this.rewardedLoadingPromise = loadTask;
		return loadTask;
	}
	preloadInterstitial() {
		if (!isAndroidNative() || !this.initialized || !this.canRequestAds) return Promise.resolve(false);
		if (this.interstitialLoaded) return Promise.resolve(true);
		if (this.interstitialLoadingPromise) return this.interstitialLoadingPromise;
		const loadTask = (async () => {
			const shouldForceNpa = this.config.isTesting && this.requestNpa === true;
			this.logInfo(`Loading Interstitial Ad [${this.modeLabel} MODE]`, {
				mode: this.modeLabel,
				appReadiness: this.config.appReadiness,
				adId: this.config.interstitialAdId,
				isTesting: this.config.isTesting,
				...shouldForceNpa ? { npa: true } : {}
			});
			try {
				const info = await AdMob.prepareInterstitial({
					adId: this.config.interstitialAdId,
					isTesting: this.config.isTesting,
					...shouldForceNpa ? { npa: true } : {},
					immersiveMode: true
				});
				this.interstitialLoaded = true;
				this.logInfo("Interstitial Ad ready", { adUnitId: info?.adUnitId });
				return true;
			} catch (err) {
				this.interstitialLoaded = false;
				this.recordError("interstitial_load", err);
				return false;
			} finally {
				this.interstitialLoadingPromise = null;
			}
		})();
		this.interstitialLoadingPromise = loadTask;
		return loadTask;
	}
	/**
	* Shows a voluntary rewarded video ad for unlocking exactly one Smart Hint.
	* Grants reward ONLY when AdMob emits RewardAdPluginEvents.Rewarded (or resolves
	* showRewardVideoAd with the reward item). Early skip/close returns reason: 'dismissed'.
	*/
	async showRewardedAdForHint() {
		if (!isAndroidNative()) return {
			granted: false,
			reason: "not_native"
		};
		if (this.adShowing) {
			this.logWarn("Rewarded ad requested while another ad is already showing");
			return {
				granted: false,
				reason: "busy"
			};
		}
		if (!(this.initialized && this.canRequestAds ? true : await this.initialize()) || !this.canRequestAds) {
			const detail = this.lastError ?? {
				code: "INIT_BLOCKED",
				message: `consentReason=${this.consentReason}`
			};
			this.logWarn("Rewarded ad unavailable: initialization/consent not ready", {
				code: detail.code,
				message: detail.message
			});
			return {
				granted: false,
				reason: "unavailable",
				errorCode: detail.code,
				errorMessage: detail.message
			};
		}
		if (!this.rewardedLoaded) {
			if (!await this.preloadRewarded()) {
				const detail = this.lastError ?? {
					code: "LOAD_FAILED",
					message: "Rewarded ad failed to load"
				};
				return {
					granted: false,
					reason: "unavailable",
					errorCode: detail.code,
					errorMessage: detail.message
				};
			}
		}
		this.adShowing = true;
		this.rewardedLoaded = false;
		let rewardEarned = false;
		let settled = false;
		const handles = [];
		try {
			return await new Promise((resolve) => {
				const finish = (result) => {
					if (settled) return;
					settled = true;
					this.logInfo("Rewarded ad flow finished", {
						granted: result.granted,
						reason: result.reason,
						errorCode: result.errorCode
					});
					resolve(result);
				};
				(async () => {
					try {
						handles.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, (reward) => {
							rewardEarned = true;
							this.logInfo("Rewarded event: Reward earned", {
								type: reward?.type,
								amount: reward?.amount
							});
						}));
						handles.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
							this.logInfo("Rewarded event: Dismissed", { rewardEarned });
							finish(rewardEarned ? {
								granted: true,
								reason: "earned"
							} : {
								granted: false,
								reason: "dismissed"
							});
						}));
						handles.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, (error) => {
							const detail = this.recordError("rewarded_show", error);
							finish({
								granted: false,
								reason: "unavailable",
								errorCode: detail.code,
								errorMessage: detail.message
							});
						}));
						this.logInfo(`Calling AdMob.showRewardVideoAd() [${this.modeLabel} MODE]`, {
							mode: this.modeLabel,
							adId: this.config.rewardedAdId
						});
						const rewardItem = await AdMob.showRewardVideoAd();
						if (rewardItem) {
							rewardEarned = true;
							this.logInfo("showRewardVideoAd resolved with reward", {
								type: rewardItem.type,
								amount: rewardItem.amount
							});
						}
					} catch (err) {
						if (extractErrorDetail(err).code === "REWARDED_AD_CANCELLED") {
							this.logInfo("Rewarded ad dismissed before reward was earned");
							finish({
								granted: false,
								reason: "dismissed"
							});
							return;
						}
						const recorded = this.recordError("rewarded_show", err);
						finish({
							granted: false,
							reason: "unavailable",
							errorCode: recorded.code,
							errorMessage: recorded.message
						});
					}
				})();
				setTimeout(() => {
					finish(rewardEarned ? {
						granted: true,
						reason: "earned"
					} : {
						granted: false,
						reason: "unavailable",
						errorCode: "TIMEOUT",
						errorMessage: "Rewarded ad callback timed out"
					});
				}, 9e4);
			});
		} finally {
			this.adShowing = false;
			await Promise.allSettled(handles.map((h) => h.remove()));
			this.preloadRewarded();
		}
	}
	/**
	* Called strictly at natural post-match breaks (Winner / Tournament Result screen).
	* Enforces match frequency + cooldown limits and silently skips when unavailable.
	*/
	async maybeShowInterstitialOnMatchEnd() {
		if (!isAndroidNative() || this.adShowing) return false;
		const now = Date.now();
		const evaluation = evaluateInterstitialEligibility(this.interstitialState, now);
		if (!evaluation.eligible) {
			this.interstitialState = evaluation.nextStateOnSkip;
			this.logInfo("Interstitial skipped by frequency limit", { completedMatchesSinceLastAd: evaluation.nextStateOnSkip.completedMatchesSinceLastAd });
			this.preloadInterstitial();
			return false;
		}
		if (!(this.initialized && this.canRequestAds ? true : await this.initialize()) || !this.canRequestAds) {
			this.interstitialState = evaluation.nextStateOnSkip;
			return false;
		}
		if (!this.interstitialLoaded) {
			if (!await this.preloadInterstitial()) {
				this.interstitialState = evaluation.nextStateOnSkip;
				return false;
			}
		}
		this.adShowing = true;
		this.interstitialLoaded = false;
		const handles = [];
		try {
			await new Promise((resolve) => {
				let settled = false;
				const finish = () => {
					if (settled) return;
					settled = true;
					resolve();
				};
				(async () => {
					try {
						handles.push(await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
							this.logInfo("Interstitial event: Dismissed");
							finish();
						}));
						handles.push(await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error) => {
							this.recordError("interstitial_show", error);
							finish();
						}));
						this.logInfo(`Calling AdMob.showInterstitial() [${this.modeLabel} MODE]`, {
							mode: this.modeLabel,
							adId: this.config.interstitialAdId
						});
						await AdMob.showInterstitial();
						this.interstitialState = recordInterstitialShown(Date.now());
					} catch (err) {
						this.recordError("interstitial_show", err);
						this.interstitialState = evaluation.nextStateOnSkip;
						finish();
					}
				})();
				setTimeout(finish, 6e4);
			});
			return true;
		} catch (err) {
			this.recordError("interstitial_show", err);
			this.interstitialState = evaluation.nextStateOnSkip;
			return false;
		} finally {
			this.adShowing = false;
			await Promise.allSettled(handles.map((h) => h.remove()));
			this.preloadInterstitial();
		}
	}
};
var adMobService = new MazeMasterAdMobService();
if (typeof window !== "undefined") window.__MAZE_MASTER_ADMOB_DIAGNOSTICS__ = () => adMobService.getDiagnostics();
// src/components/AvatarBadge.tsx
var AvatarBadge = ({ avatarId, size = 40, className = "" }) => {
	const option = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
	const renderIcon = () => {
		switch (option.id) {
			case "crown": return /* @__PURE__ */ import_jsx_runtime.jsx("path", {
				d: "M6 17l1.5-8 4.5 4 4.5-4L18 17H6zm0 2h12v1.5H6V19z",
				fill: option.primary,
				stroke: "#17120e",
				strokeWidth: "0.6",
				strokeLinejoin: "round"
			});
			case "knight": return /* @__PURE__ */ import_jsx_runtime.jsx("path", {
				d: "M8 19v-2l1.5-1.5V12L7.5 11 9 7.5 13 5l1.5 1.5c1.5.5 2.5 2 2.5 4 0 1.8-.8 3.2-2 4.2V16l1.5 1.5V19H8zm4-10.5a1 1 0 100-2 1 1 0 000 2z",
				fill: option.primary,
				stroke: "#17120e",
				strokeWidth: "0.5",
				strokeLinejoin: "round"
			});
			case "phoenix": return /* @__PURE__ */ import_jsx_runtime.jsx("path", {
				d: "M12 5c1.2 2.2 1.2 4 0 5.5 2-1 4.2-2.2 5.5-4-.2 3.2-1.8 5.4-4 6.5 1.4.3 2.5 1.2 3 2.5-1.6-.4-3-.2-4.5.8V19h-1v-2.7c-1.5-1-2.9-1.2-4.5-.8.5-1.3 1.6-2.2 3-2.5-2.2-1.1-3.8-3.3-4-6.5 1.3 1.8 3.5 3 5.5 4-1.2-1.5-1.2-3.3 0-5.5z",
				fill: option.primary,
				stroke: "#17120e",
				strokeWidth: "0.5",
				strokeLinejoin: "round"
			});
			case "compass": return /* @__PURE__ */ import_jsx_runtime.jsxs("g", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
					cx: "12",
					cy: "12",
					r: "6.5",
					fill: "none",
					stroke: option.primary,
					strokeWidth: "1.4"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("polygon", {
					points: "12,7 14,12 12,17 10,12",
					fill: option.primary
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
					cx: "12",
					cy: "12",
					r: "1.2",
					fill: "#17120e"
				})
			] });
			case "owl": return /* @__PURE__ */ import_jsx_runtime.jsxs("g", { children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("path", {
					d: "M7 9l2-3 3 2 3-2 2 3c.6 1.2.8 2.6.6 4.2-.3 2.8-2.3 5-5.6 5.3-3.3-.3-5.3-2.5-5.6-5.3-.2-1.6 0-3 .6-4.2z",
					fill: option.primary,
					stroke: "#17120e",
					strokeWidth: "0.5"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
					cx: "9.8",
					cy: "11.2",
					r: "1.4",
					fill: "#17120e"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
					cx: "14.2",
					cy: "11.2",
					r: "1.4",
					fill: "#17120e"
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("polygon", {
					points: "12,12.5 13.1,14.2 10.9,14.2",
					fill: "#17120e"
				})
			] });
			case "shield": return /* @__PURE__ */ import_jsx_runtime.jsx("path", {
				d: "M12 4.5l6.5 2.6v5c0 4-2.8 6.9-6.5 8-3.7-1.1-6.5-4-6.5-8v-5L12 4.5zm0 3.2v9.4c2.1-.9 3.6-2.7 3.8-5V8.9L12 7.7z",
				fill: option.primary,
				stroke: "#17120e",
				strokeWidth: "0.5",
				strokeLinejoin: "round"
			});
			case "star": return /* @__PURE__ */ import_jsx_runtime.jsx("polygon", {
				points: "12,4.5 14.2,9.3 19.4,9.9 15.5,13.5 16.6,18.7 12,16.1 7.4,18.7 8.5,13.5 4.6,9.9 9.8,9.3",
				fill: option.primary,
				stroke: "#17120e",
				strokeWidth: "0.5",
				strokeLinejoin: "round"
			});
			default: return /* @__PURE__ */ import_jsx_runtime.jsx("path", {
				d: "M12.6 4.5c.8 2.4 3.4 4.1 4.2 7.2.6 2.6-.7 5.5-3.1 6.7-2.6 1.3-5.9.2-6.9-2.5-.8-2.2 0-4.8 1.9-6.6.1 1.2.6 2.2 1.4 2.7-.2-2.8 1-5.4 2.5-7.5z",
				fill: option.primary,
				stroke: "#17120e",
				strokeWidth: "0.5",
				strokeLinejoin: "round"
			});
		}
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
		width: size,
		height: size,
		viewBox: "0 0 24 24",
		className: `shrink-0 rounded-full ${className}`,
		"aria-label": option.label,
		role: "img",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
				cx: "12",
				cy: "12",
				r: "11",
				fill: option.accent,
				stroke: option.primary,
				strokeWidth: "1.5"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
				cx: "12",
				cy: "12",
				r: "9",
				fill: "none",
				stroke: "rgba(255,255,255,0.16)",
				strokeWidth: "0.6"
			}),
			renderIcon()
		]
	});
};
// src/components/MazeMasterLogo.tsx
var MazeMasterLogo = ({ compact = false }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "flex flex-col items-center text-center select-none",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
				width: compact ? 42 : 68,
				height: compact ? 42 : 68,
				viewBox: "0 0 64 64",
				fill: "none",
				xmlns: "http://www.w3.org/2000/svg",
				"aria-hidden": "true",
				className: compact ? "mb-2" : "mb-3 [@media(max-height:500px)]:w-10 [@media(max-height:500px)]:h-10 [@media(max-height:500px)]:mb-1",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("rect", {
						x: "5",
						y: "5",
						width: "54",
						height: "54",
						rx: "10",
						fill: "#1b1511",
						stroke: "#d4a652",
						strokeWidth: "2.5"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: "M16 48V16H36V28H24V36H48V48H32",
						stroke: "#d4a652",
						strokeWidth: "3.2",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: "M48 16V28",
						stroke: "#f87171",
						strokeWidth: "3.2",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
						cx: "48",
						cy: "18",
						r: "3.5",
						fill: "#f87171"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
						cx: "16",
						cy: "46",
						r: "3.5",
						fill: "#60a5fa"
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
				className: `font-display font-extrabold tracking-[0.14em] text-[#f8f1e5] leading-none ${compact ? "text-2xl" : "text-[clamp(2rem,5.5vw,3.35rem)] [@media(max-height:500px)]:text-[1.65rem]"}`,
				style: { textShadow: "0 4px 24px rgba(0,0,0,0.85)" },
				children: "MAZE MASTER"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-3 mt-2.5 [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:gap-2",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "h-px w-7 [@media(max-height:500px)]:w-5 bg-[#d4a652]/70",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-[12px] sm:text-[13px] [@media(max-height:500px)]:text-[10px] font-medium tracking-[0.2em] text-[#d4a652]",
						children: "THE ULTIMATE MAZE BATTLE"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "h-px w-7 [@media(max-height:500px)]:w-5 bg-[#d4a652]/70",
						"aria-hidden": "true"
					})
				]
			})
		]
	});
};
// src/components/OverlayScreens.tsx
var SURFACE_STYLE$1 = { backgroundColor: "rgba(20, 16, 13, 0.94)" };
var DIFFICULTY_OPTIONS = [
	{
		id: "easy",
		name: "Easy",
		desc: "Simple legal moves and occasional light walls."
	},
	{
		id: "medium",
		name: "Medium",
		desc: "Follows shortest paths and blocks strategically."
	},
	{
		id: "hard",
		name: "Hard",
		desc: "Looks ahead to protect its route and trap yours."
	},
	{
		id: "expert",
		name: "Expert",
		desc: "Deep alpha-beta search balancing path, tempo, and walls."
	}
];
var THEME_OPTIONS = [
	{
		id: "walnut",
		label: "Classic Walnut",
		swatch: "#6d4a2f",
		border: "#d4a652"
	},
	{
		id: "obsidian",
		label: "Obsidian Futurist",
		swatch: "#1e293b",
		border: "#38bdf8"
	},
	{
		id: "jungle",
		label: "Jungle Maze",
		swatch: "#1e4620",
		border: "#4ade80"
	},
	{
		id: "ice",
		label: "Ice Kingdom",
		swatch: "#38bdf8",
		border: "#bae6fd"
	},
	{
		id: "lava",
		label: "Lava Fortress",
		swatch: "#7f1d1d",
		border: "#fb923c"
	},
	{
		id: "galaxy",
		label: "Space Galaxy",
		swatch: "#312e81",
		border: "#c084fc"
	}
];
var MainMenu = ({ profile, onLocalPlay, onVsAI, onDailyChallenges, onTournament, onReplays, onProfile, onHowToPlay, onSettings }) => {
	const levelInfo = profile ? getLevelInfo(profile.xp) : null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-30 flex flex-col items-center justify-between safe-main-menu overflow-y-auto panel-scroll pointer-events-none",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 -z-10 pointer-events-none",
				style: { background: "linear-gradient(180deg, rgba(16,12,10,0.82) 0%, rgba(16,12,10,0.08) 28%, rgba(16,12,10,0.08) 54%, rgba(16,12,10,0.88) 100%)" }
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "relative w-full flex flex-col items-center gap-2 sm:gap-1 [@media(max-height:500px)]:gap-0 shrink-0",
				children: [profile && onProfile && levelInfo && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "w-full flex justify-end pointer-events-auto [@media(max-height:500px)]:absolute [@media(max-height:500px)]:top-0 [@media(max-height:500px)]:right-0 [@media(max-height:500px)]:w-auto",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onProfile,
						"aria-label": "Open player profile",
						className: "flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[#d4a652]/35 hover:border-[#d4a652] hover:bg-[#2a211b] transition cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.45)]",
						style: SURFACE_STYLE$1,
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(AvatarBadge, {
							avatarId: profile.avatarId,
							size: 30
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-left leading-tight",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "text-xs font-display font-bold text-[#f8f1e5] max-w-[96px] truncate",
								children: profile.name || "Challenger"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1.5 text-[10px] font-mono-num text-[#d4a652]",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["Lv.", levelInfo.level] }),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[#7a6d5d]",
										children: "·"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "flex items-center gap-0.5 text-[#e5dccf]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Coins, { className: "w-2.5 h-2.5 text-[#d4a652]" }), profile.coins]
									})
								]
							})]
						})]
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "mt-0 sm:-mt-2 [@media(max-height:500px)]:mt-0",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(MazeMasterLogo, {})
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "w-full max-w-[360px] sm:max-w-[460px] [@media(max-height:500px)]:max-w-[520px] flex flex-col gap-2 sm:gap-2.5 [@media(max-height:500px)]:gap-1.5 pointer-events-auto mb-0.5 [@media(max-height:500px)]:mb-0 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 [@media(max-height:500px)]:gap-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							"data-start": "true",
							onClick: onLocalPlay,
							className: "w-full min-h-[48px] [@media(max-height:500px)]:min-h-[40px] px-4 rounded-xl bg-[#d4a652] hover:bg-[#e1b664] active:scale-[0.98] text-[#17120e] font-display font-bold text-sm sm:text-[15px] [@media(max-height:500px)]:text-sm flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Users, { className: "w-4.5 h-4.5 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Play Local 2 Player" })]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onVsAI,
							className: "w-full min-h-[48px] [@media(max-height:500px)]:min-h-[40px] px-4 rounded-xl border border-[#d4a652]/45 hover:bg-[#2a211b] active:scale-[0.98] text-[#f5efe6] font-display font-semibold text-sm sm:text-[15px] [@media(max-height:500px)]:text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition cursor-pointer whitespace-nowrap",
							style: SURFACE_STYLE$1,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Cpu, { className: "w-4.5 h-4.5 text-[#d4a652] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Play vs AI" })]
						})]
					}),
					(onDailyChallenges || onTournament) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-2 gap-2.5 [@media(max-height:500px)]:gap-2",
						children: [onDailyChallenges && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onDailyChallenges,
							className: "min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-3 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#f5efe6] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer",
							style: SURFACE_STYLE$1,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Calendar, { className: "w-4 h-4 text-[#34d399] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "truncate",
								children: "Daily"
							})]
						}), onTournament && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onTournament,
							className: "min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-3 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#f5efe6] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer",
							style: SURFACE_STYLE$1,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trophy, { className: "w-4 h-4 text-[#d4a652] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "truncate",
								children: "Tournament"
							})]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-3 gap-2",
						children: [
							onReplays && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: onReplays,
								className: "min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-2 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#e5dccf] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer",
								style: SURFACE_STYLE$1,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(History, { className: "w-3.5 h-3.5 text-[#d4a652] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Replays" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: onHowToPlay,
								className: `min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-2 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#e5dccf] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer ${onReplays ? "" : "col-span-1"}`,
								style: SURFACE_STYLE$1,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { className: "w-3.5 h-3.5 text-[#d4a652] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Rules" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: onSettings,
								className: "min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-2 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#e5dccf] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer",
								style: SURFACE_STYLE$1,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Settings, { className: "w-3.5 h-3.5 text-[#d4a652] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Settings" })]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-center text-[11px] [@media(max-height:500px)]:text-[10px] text-[#c7baa9]/80 mt-0.5 [@media(max-height:500px)]:mt-0",
						children: "Race across the 9×9 maze · 10 walls per player"
					})
				]
			})
		]
	});
};
var ModeSelectionScreen = ({ onSelectLocal, onSelectAI, onBack }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/55",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-md max-h-full overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/30 p-6 shadow-2xl",
			style: SURFACE_STYLE$1,
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between mb-5",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
					className: "font-display text-2xl font-bold text-[#f8f1e5]",
					children: "Choose Mode"
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onBack,
					"aria-label": "Back to main menu",
					className: "w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-col gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					onClick: onSelectLocal,
					className: "w-full text-left p-4 rounded-xl border border-[#60a5fa]/35 bg-[#2563eb]/10 hover:bg-[#2563eb]/20 transition cursor-pointer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-3 mb-1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Users, { className: "w-5 h-5 text-[#60a5fa]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "font-display font-bold text-lg text-[#f8f1e5]",
							children: "Local 2 Player"
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-sm text-[#c7baa9]",
						children: "Pass-and-play battle on one device. Blue moves first, Red follows."
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					onClick: onSelectAI,
					className: "w-full text-left p-4 rounded-xl border border-[#f87171]/35 bg-[#dc2626]/10 hover:bg-[#dc2626]/20 transition cursor-pointer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-3 mb-1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Cpu, { className: "w-5 h-5 text-[#f87171]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "font-display font-bold text-lg text-[#f8f1e5]",
							children: "Single Player vs AI"
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-sm text-[#c7baa9]",
						children: "Control Blue against the computer across 4 strategic skill levels."
					})]
				})]
			})]
		})
	});
};
var AIDifficultyScreen = ({ selected, onSelect, onStart, onBack }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/55",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-md max-h-full overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/30 p-6 shadow-2xl",
			style: SURFACE_STYLE$1,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between mb-4",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "Select Difficulty"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onBack,
						"aria-label": "Back",
						className: "w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-sm text-[#c7baa9] mb-4",
					children: "You play as Blue (bottom). AI controls Red (top)."
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex flex-col gap-2.5 mb-5",
					children: DIFFICULTY_OPTIONS.map((opt) => {
						const active = selected === opt.id;
						return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							"aria-pressed": active,
							onClick: () => onSelect(opt.id),
							className: `w-full text-left px-4 py-3.5 rounded-xl border transition cursor-pointer ${active ? "border-[#d4a652] bg-[#d4a652]/18" : "border-white/12 hover:bg-white/5"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-display font-bold text-base text-[#f8f1e5]",
									children: opt.name
								}), active && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-xs font-semibold text-[#d4a652]",
									children: "Selected"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] mt-0.5",
								children: opt.desc
							})]
						}, opt.id);
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					"data-start": "true",
					onClick: onStart,
					className: "w-full min-h-[50px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] active:scale-[0.98] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4.5 h-4.5 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Start Match" })]
				})
			]
		})
	});
};
var HowToPlayScreen = ({ onClose }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/60",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-lg max-h-[min(88vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-6 shadow-2xl",
			style: SURFACE_STYLE$1,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between mb-4 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "How to Play"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close instructions",
						className: "w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "panel-scroll overflow-y-auto pr-1 flex flex-col gap-5 text-sm text-[#e5dccf]",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-[#c7baa9] leading-relaxed",
							children: "Reach the opposite side of the 9×9 board before your opponent. Blue races to the top row; Red races to the bottom row. On each turn, either move your pawn OR place one wall."
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-4 border-t border-white/10 pt-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
								width: "72",
								height: "72",
								viewBox: "0 0 72 72",
								className: "shrink-0",
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "2",
										y: "2",
										width: "68",
										height: "68",
										rx: "8",
										fill: "#231c17",
										stroke: "#d4a652",
										strokeOpacity: "0.35"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "25",
										y1: "2",
										x2: "25",
										y2: "70",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "47",
										y1: "2",
										x2: "47",
										y2: "70",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "2",
										y1: "25",
										x2: "70",
										y2: "25",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "2",
										y1: "47",
										x2: "70",
										y2: "47",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "36",
										cy: "36",
										r: "8",
										fill: "#2563eb",
										stroke: "#93c5fd",
										strokeWidth: "1.5"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "36",
										cy: "14",
										r: "5",
										fill: "#60a5fa",
										fillOpacity: "0.5"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "36",
										cy: "58",
										r: "5",
										fill: "#60a5fa",
										fillOpacity: "0.5"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "14",
										cy: "36",
										r: "5",
										fill: "#60a5fa",
										fillOpacity: "0.5"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "58",
										cy: "36",
										r: "5",
										fill: "#60a5fa",
										fillOpacity: "0.5"
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "font-display font-bold text-base text-[#f8f1e5] mb-1",
								children: "1. Move One Square"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] leading-relaxed",
								children: "Tap any glowing square to move up, down, left, or right. Pawns cannot move through walls."
							})] })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-4 border-t border-white/10 pt-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
								width: "72",
								height: "72",
								viewBox: "0 0 72 72",
								className: "shrink-0",
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "2",
										y: "2",
										width: "68",
										height: "68",
										rx: "8",
										fill: "#231c17",
										stroke: "#d4a652",
										strokeOpacity: "0.35"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "25",
										y1: "2",
										x2: "25",
										y2: "70",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "47",
										y1: "2",
										x2: "47",
										y2: "70",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "2",
										y1: "25",
										x2: "70",
										y2: "25",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "2",
										y1: "47",
										x2: "70",
										y2: "47",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "22",
										y1: "24",
										x2: "50",
										y2: "24",
										stroke: "#d4a652",
										strokeWidth: "4",
										strokeLinecap: "round"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "36",
										cy: "58",
										r: "7.5",
										fill: "#2563eb",
										stroke: "#93c5fd",
										strokeWidth: "1.5"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "36",
										cy: "36",
										r: "7.5",
										fill: "#dc2626",
										stroke: "#fca5a5",
										strokeWidth: "1.5"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "14",
										cy: "36",
										r: "5",
										fill: "#f59e0b"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "58",
										cy: "36",
										r: "5",
										fill: "#f59e0b"
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "font-display font-bold text-base text-[#f8f1e5] mb-1",
								children: "2. Jump & Diagonal Sidestep"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] leading-relaxed",
								children: "Face-to-face pawns jump straight over each other. If a wall or edge blocks the landing square, amber diagonal sidesteps unlock."
							})] })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-4 border-t border-white/10 pt-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
								width: "72",
								height: "72",
								viewBox: "0 0 72 72",
								className: "shrink-0",
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "2",
										y: "2",
										width: "68",
										height: "68",
										rx: "8",
										fill: "#231c17",
										stroke: "#d4a652",
										strokeOpacity: "0.35"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "25",
										y1: "2",
										x2: "25",
										y2: "70",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "47",
										y1: "2",
										x2: "47",
										y2: "70",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "2",
										y1: "25",
										x2: "70",
										y2: "25",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("line", {
										x1: "2",
										y1: "47",
										x2: "70",
										y2: "47",
										stroke: "#473a2f"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "6",
										y: "22.5",
										width: "40",
										height: "5",
										rx: "2",
										fill: "#2563eb"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("rect", {
										x: "44.5",
										y: "26",
										width: "5",
										height: "40",
										rx: "2",
										fill: "#dc2626"
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "font-display font-bold text-base text-[#f8f1e5] mb-1",
								children: "3. Place Strategic Walls"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] leading-relaxed",
								children: "Each player starts with 10 walls. Every wall spans two adjacent edges and cannot overlap or cross another wall."
							})] })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "border-t border-white/10 pt-4 pb-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "font-display font-bold text-base text-[#f8f1e5] mb-1",
								children: "4. Always Leave a Path"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] leading-relaxed",
								children: "You may never completely box in yourself or your opponent. Every wall is checked automatically so at least one legal route always stays open."
							})]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					className: "mt-5 w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0",
					children: "Got It"
				})
			]
		})
	});
};
var SettingsScreen = ({ settings, onChange, onClose, playerName, activeLegalDoc: controlledLegalDoc, onChangeLegalDoc }) => {
	const [copiedEmail, setCopiedEmail] = import_react$1.useState(false);
	const [internalLegalDoc, setInternalLegalDoc] = import_react$1.useState(null);
	const activeLegalDoc = controlledLegalDoc !== void 0 ? controlledLegalDoc : internalLegalDoc;
	const setActiveLegalDoc = import_react$1.useCallback((doc) => {
		if (onChangeLegalDoc) onChangeLegalDoc(doc);
		else setInternalLegalDoc(doc);
	}, [onChangeLegalDoc]);
	const [privacyOptionsRequired, setPrivacyOptionsRequired] = import_react$1.useState(() => adMobService.isPrivacyOptionsRequired());
	const [privacyOptionsBusy, setPrivacyOptionsBusy] = import_react$1.useState(false);
	const [privacyOptionsError, setPrivacyOptionsError] = import_react$1.useState(null);
	const [privacyOptionsSaved, setPrivacyOptionsSaved] = import_react$1.useState(false);
	const copyTimerRef = import_react$1.useRef(null);
	import_react$1.useEffect(() => {
		setPrivacyOptionsRequired(adMobService.isPrivacyOptionsRequired());
		const unsubscribe = adMobService.onPrivacyOptionsStatusChange(() => {
			setPrivacyOptionsRequired(adMobService.isPrivacyOptionsRequired());
		});
		return () => {
			unsubscribe();
			if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
		};
	}, []);
	const handleOpenPrivacyOptions = async () => {
		if (privacyOptionsBusy) return;
		setPrivacyOptionsBusy(true);
		setPrivacyOptionsError(null);
		setPrivacyOptionsSaved(false);
		try {
			const result = await adMobService.showPrivacyOptionsForm();
			if (!result.ok) setPrivacyOptionsError(result.errorMessage || "Privacy options form could not be opened right now.");
			else setPrivacyOptionsSaved(true);
		} catch {
			setPrivacyOptionsError("Privacy options form could not be opened right now.");
		} finally {
			setPrivacyOptionsBusy(false);
			setPrivacyOptionsRequired(adMobService.isPrivacyOptionsRequired());
		}
	};
	const toggle = (key) => {
		onChange({
			...settings,
			[key]: !settings[key]
		});
	};
	const mailtoHref = import_react$1.useMemo(() => buildFeedbackMailto({ playerName }), [playerName]);
	const handleCopyEmail = async () => {
		let copied = false;
		try {
			if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
				await navigator.clipboard.writeText(FEEDBACK_EMAIL);
				copied = true;
			}
		} catch {
			copied = false;
		}
		if (!copied) try {
			const el = document.createElement("textarea");
			el.value = FEEDBACK_EMAIL;
			el.setAttribute("readonly", "");
			el.style.position = "fixed";
			el.style.opacity = "0";
			el.style.left = "-9999px";
			document.body.appendChild(el);
			el.select();
			el.setSelectionRange(0, el.value.length);
			copied = document.execCommand("copy");
			document.body.removeChild(el);
		} catch {
			copied = false;
		}
		if (copied) {
			setCopiedEmail(true);
			if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
			copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2400);
		}
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/60",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-md max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl",
			style: SURFACE_STYLE$1,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between mb-4 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "Settings"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close settings",
						className: "w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "panel-scroll overflow-y-auto pr-1 flex flex-col gap-4",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-xs font-semibold text-[#c7baa9] mb-2",
							children: "Board Theme"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "grid grid-cols-2 gap-2",
							children: THEME_OPTIONS.map((t) => {
								const active = settings.theme === t.id;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => onChange({
										...settings,
										theme: t.id
									}),
									className: `min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${active ? "border-[#d4a652] bg-[#d4a652]/20 text-[#f8f1e5]" : "border-white/12 text-[#c7baa9] hover:bg-white/5"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "w-3.5 h-3.5 rounded-full shrink-0 border",
										style: {
											backgroundColor: t.swatch,
											borderColor: t.border
										},
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "truncate",
										children: t.label
									})]
								}, t.id);
							})
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-xs font-semibold text-[#c7baa9] mb-2",
							children: "Camera View"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "grid grid-cols-3 gap-2",
							children: [
								{
									id: "iso",
									label: "Isometric"
								},
								{
									id: "top",
									label: "Top-Down"
								},
								{
									id: "player",
									label: "Follow Turn"
								}
							].map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								"aria-pressed": settings.cameraPreset === c.id,
								onClick: () => onChange({
									...settings,
									cameraPreset: c.id
								}),
								className: `min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${settings.cameraPreset === c.id ? "border-[#d4a652] bg-[#d4a652]/20 text-[#f8f1e5]" : "border-white/12 text-[#c7baa9] hover:bg-white/5"}`,
								children: c.label
							}, c.id))
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "border-t border-white/10 pt-3 flex flex-col gap-3",
							children: [
								{
									key: "sfxEnabled",
									label: "Sound Effects"
								},
								{
									key: "musicEnabled",
									label: "Background Music"
								},
								{
									key: "showLegalMoves",
									label: "Highlight Legal Moves"
								},
								{
									key: "showPathHint",
									label: "Show Shortest Path Guide"
								}
							].map((item) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between min-h-[40px]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-sm text-[#e8dfd1]",
									children: item.label
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									role: "switch",
									"aria-checked": settings[item.key],
									"aria-label": item.label,
									onClick: () => toggle(item.key),
									className: `w-12 h-7 rounded-full transition-colors relative cursor-pointer ${settings[item.key] ? "bg-[#d4a652]" : "bg-[#3c342e]"}`,
									children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { className: `absolute top-1 w-5 h-5 rounded-full bg-[#17120e] transition-transform ${settings[item.key] ? "left-6" : "left-1"}` })
								})]
							}, item.key))
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "border-t border-white/10 pt-3 flex flex-col gap-2.5",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "text-xs font-semibold text-[#c7baa9]",
									children: "Game Feedback"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
									href: mailtoHref,
									"data-testid": "send-feedback-btn",
									className: "w-full min-h-[46px] px-4 rounded-xl border border-[#d4a652]/60 bg-[#d4a652]/18 hover:bg-[#d4a652]/28 text-[#f8f1e5] font-display font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Mail, {
										className: "w-4 h-4 text-[#f5d27a] shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Send Feedback" })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "text-[11px] text-[#c7baa9]",
											children: "No email app configured? Contact us at:"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "text-xs font-semibold text-[#f5d27a] truncate select-all",
											"data-testid": "feedback-email-address",
											children: FEEDBACK_EMAIL
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: handleCopyEmail,
										"data-testid": "copy-feedback-email-btn",
										className: "shrink-0 min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 text-xs font-semibold text-[#f8f1e5] flex items-center gap-1.5 transition cursor-pointer",
										children: copiedEmail ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Check, {
											className: "w-3.5 h-3.5 text-emerald-400",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-emerald-300",
											children: "Copied!"
										})] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Copy, {
											className: "w-3.5 h-3.5 text-[#c7baa9]",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Copy Email" })] })
									})]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "border-t border-white/10 pt-3 flex flex-col gap-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "text-xs font-semibold text-[#c7baa9]",
									children: "Privacy & Legal"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										"data-testid": "privacy-policy-btn",
										onClick: () => setActiveLegalDoc("privacy"),
										className: "min-h-[44px] px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold text-[#f8f1e5] flex items-center justify-center gap-1.5 transition cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShieldCheck, {
											className: "w-4 h-4 text-[#d4a652] shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Privacy Policy" })]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										"data-testid": "terms-of-service-btn",
										onClick: () => setActiveLegalDoc("terms"),
										className: "min-h-[44px] px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold text-[#f8f1e5] flex items-center justify-center gap-1.5 transition cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileText, {
											className: "w-4 h-4 text-[#d4a652] shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Terms" })]
									})]
								}),
								privacyOptionsRequired && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									"data-testid": "privacy-options-btn",
									disabled: privacyOptionsBusy,
									onClick: handleOpenPrivacyOptions,
									className: "w-full min-h-[44px] px-4 rounded-xl border border-[#d4a652]/50 bg-[#d4a652]/12 hover:bg-[#d4a652]/22 disabled:opacity-60 text-xs sm:text-sm font-semibold text-[#f8f1e5] flex items-center justify-center gap-2 transition cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShieldCheck, {
										className: "w-4 h-4 text-[#f5d27a] shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: privacyOptionsBusy ? "Opening Privacy Options..." : "Privacy Options" })]
								}),
								privacyOptionsError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									role: "alert",
									"data-testid": "privacy-options-error",
									className: "rounded-xl border border-red-400/35 bg-red-950/40 px-3 py-2 text-xs text-red-200",
									children: privacyOptionsError
								}),
								privacyOptionsSaved && !privacyOptionsError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									role: "status",
									"data-testid": "privacy-options-saved",
									className: "rounded-xl border border-emerald-400/30 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200",
									children: "Privacy preferences updated."
								})
							]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					className: "mt-5 w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0",
					children: "Done"
				})
			]
		}), activeLegalDoc && /* @__PURE__ */ import_jsx_runtime.jsx(LegalDocumentModal, {
			title: activeLegalDoc === "privacy" ? "Privacy Policy" : "Terms of Service",
			sections: activeLegalDoc === "privacy" ? PRIVACY_POLICY_SECTIONS : TERMS_OF_SERVICE_SECTIONS,
			onClose: () => setActiveLegalDoc(null)
		})]
	});
};
var LegalDocumentModal = ({ title, sections, onClose }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-40 flex items-center justify-center safe-overlay-sm bg-black/75",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": title,
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-md max-h-[min(88vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/35 p-5 sm:p-6 shadow-2xl",
			style: SURFACE_STYLE$1,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between mb-1 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
						className: "font-display text-xl font-bold text-[#f8f1e5]",
						children: title
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": `Close ${title}`,
						className: "w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "text-[11px] text-[#d4a652] mb-3 shrink-0",
					children: ["Last updated: ", LEGAL_LAST_UPDATED]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "panel-scroll overflow-y-auto pr-1.5 flex flex-col gap-4 text-xs sm:text-sm text-[#dfd4c5] leading-relaxed",
					children: sections.map((section) => /* @__PURE__ */ import_jsx_runtime.jsxs("section", { children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("h4", {
							className: "font-display font-bold text-[#f5d27a] mb-1.5",
							children: section.heading
						}),
						section.paragraphs.map((paragraph, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "mb-1.5 text-[#d6c9b8]",
							children: paragraph
						}, idx)),
						section.bullets && /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
							className: "list-disc pl-5 flex flex-col gap-1 text-[#d6c9b8]",
							children: section.bullets.map((bullet, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: bullet }, idx))
						})
					] }, section.heading))
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					className: "mt-4 w-full min-h-[46px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0",
					children: "Close"
				})
			]
		})
	});
};
var PauseMenu = ({ onResume, onRestart, onHowToPlay, onSettings, onMainMenu }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay-compact bg-black/60",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-xs max-h-[min(92vh,100%)] overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/30 p-6 [@media(max-height:500px)]:p-4 shadow-2xl",
			style: SURFACE_STYLE$1,
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
				className: "font-display text-2xl [@media(max-height:500px)]:text-lg font-bold text-[#f8f1e5] text-center mb-5 [@media(max-height:500px)]:mb-3",
				children: "Game Paused"
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-col gap-2.5 [@media(max-height:500px)]:gap-1.5",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onResume,
						className: "w-full min-h-[48px] [@media(max-height:500px)]:min-h-[40px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Resume" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onRestart,
						className: "w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Restart Match" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onHowToPlay,
						className: "w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "How to Play" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onSettings,
						className: "w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Settings, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Settings" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onMainMenu,
						className: "w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/10 hover:bg-white/10 text-[#c7baa9] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer mt-1 [@media(max-height:500px)]:mt-0.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(House, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Main Menu" })]
					})
				]
			})]
		})
	});
};
var WinnerScreen = ({ gameState, gameMode, aiDifficulty, reward, onWatchReplay, onPlayAgain, onChangeMode, onMainMenu }) => {
	const isBlueWin = (gameState.winner ?? "blue") === "blue";
	const elapsedSec = Math.max(1, Math.round(((gameState.endedAt ?? Date.now()) - gameState.startedAt) / 1e3));
	const mins = Math.floor(elapsedSec / 60);
	const secs = elapsedSec % 60;
	const blueWallsUsed = gameState.history.filter((h) => h.player === "blue" && h.action.type === "wall").length;
	const redWallsUsed = gameState.history.filter((h) => h.player === "red" && h.action.type === "wall").length;
	const headline = gameMode === "ai" || gameMode === "daily" ? isBlueWin ? "Victory" : "AI Wins" : isBlueWin ? "Blue Wins" : "Red Wins";
	const subtitle = gameMode === "daily" ? isBlueWin ? "Daily maze challenge cleared!" : `${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)} AI defended the maze.` : gameMode === "ai" ? isBlueWin ? `You outsmarted ${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)} AI.` : `${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)} AI reached your goal row first.` : "First pawn to cross the maze claims the crown.";
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/55",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-sm max-h-[min(92vh,100%)] overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/45 p-6 shadow-2xl text-center",
			style: SURFACE_STYLE$1,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: `w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3 ${isBlueWin ? "bg-[#2563eb]/25 text-[#60a5fa]" : "bg-[#dc2626]/25 text-[#f87171]"}`,
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Trophy, { className: "w-8 h-8" })
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
					className: "font-display text-3xl font-extrabold text-[#f8f1e5]",
					children: headline
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-sm text-[#c7baa9] mt-1 mb-4",
					children: subtitle
				}),
				reward && !reward.duplicatePrevented && reward.xpEarned > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "rounded-xl border border-[#d4a652]/35 bg-[#d4a652]/12 p-3 mb-4 text-left",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between text-xs font-mono-num",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "font-bold text-[#d4a652]",
								children: [
									"+",
									reward.xpEarned,
									" XP"
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "font-bold text-[#f8f1e5] flex items-center gap-1",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx(Coins, { className: "w-3.5 h-3.5 text-[#d4a652]" }),
									"+",
									reward.coinsEarned
								]
							})]
						}),
						reward.leveledUp && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-xs font-display font-bold text-[#34d399] mt-1",
							children: ["Level Up! Reached Level ", reward.newLevel]
						}),
						reward.newlyUnlockedAchievements.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "mt-2 pt-2 border-t border-[#d4a652]/20 flex flex-col gap-1",
							children: reward.newlyUnlockedAchievements.map((id) => {
								const def = ACHIEVEMENTS.find((a) => a.id === id);
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-1.5 text-[11px] text-[#f8f1e5]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Award, { className: "w-3.5 h-3.5 text-[#d4a652] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "font-semibold",
										children: ["Achievement Unlocked: ", def?.title ?? id]
									})]
								}, id);
							})
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "grid grid-cols-3 gap-2 border-y border-white/10 py-3.5 mb-4 font-mono-num",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-lg font-bold text-[#f8f1e5]",
							children: gameState.turnCount
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-[11px] text-[#a99b88] font-sans",
							children: "Moves"
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-lg font-bold text-[#f8f1e5]",
							children: [
								blueWallsUsed,
								"/",
								redWallsUsed
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-[11px] text-[#a99b88] font-sans",
							children: "Walls (B/R)"
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-lg font-bold text-[#f8f1e5]",
							children: [
								mins,
								":",
								secs.toString().padStart(2, "0")
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-[11px] text-[#a99b88] font-sans",
							children: "Time"
						})] })
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex flex-col gap-2.5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							"data-start": "true",
							onClick: onPlayAgain,
							className: "w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4.5 h-4.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Play Again" })]
						}),
						onWatchReplay && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onWatchReplay,
							className: "w-full min-h-[44px] rounded-xl border border-[#d4a652]/35 hover:bg-[#d4a652]/12 text-[#f8f1e5] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(History, { className: "w-4 h-4 text-[#d4a652]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Watch Replay" })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-2 gap-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onChangeMode,
								className: "min-h-[44px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] text-sm font-medium cursor-pointer",
								children: "Change Mode"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onMainMenu,
								className: "min-h-[44px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] text-sm font-medium cursor-pointer",
								children: "Main Menu"
							})]
						})
					]
				})
			]
		})
	});
};
// src/components/V2Screens.tsx
var SURFACE_STYLE = { backgroundColor: "rgba(20, 16, 13, 0.94)" };
var DIFF_LABELS = {
	easy: "Easy",
	medium: "Medium",
	hard: "Hard",
	expert: "Expert"
};
var MiniBoardPreview = ({ setup }) => {
	const cell = 10;
	const pad = 4;
	const size = 98;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
		width: 72,
		height: 72,
		viewBox: `0 0 ${size} ${size}`,
		className: "shrink-0 rounded-lg border border-[#d4a652]/30 bg-[#1f1914]",
		"aria-hidden": "true",
		children: [
			Array.from({ length: 9 }).map((_, r) => Array.from({ length: 9 }).map((__, c) => /* @__PURE__ */ import_jsx_runtime.jsx("rect", {
				x: pad + c * cell + .5,
				y: pad + r * cell + .5,
				width: 9,
				height: 9,
				rx: 1,
				fill: (r + c) % 2 === 0 ? "#2f261f" : "#28201a"
			}, `${r}-${c}`))),
			setup.walls.map((w, i) => {
				const color = w.owner === "blue" ? "#60a5fa" : "#f87171";
				if (w.orientation === "H") return /* @__PURE__ */ import_jsx_runtime.jsx("rect", {
					x: pad + w.col * cell,
					y: pad + (w.row + 1) * cell - 1.3,
					width: 20,
					height: 2.6,
					rx: 1,
					fill: color
				}, i);
				return /* @__PURE__ */ import_jsx_runtime.jsx("rect", {
					x: pad + (w.col + 1) * cell - 1.3,
					y: pad + w.row * cell,
					width: 2.6,
					height: 20,
					rx: 1,
					fill: color
				}, i);
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
				cx: pad + setup.positions.blue.col * cell + cell / 2,
				cy: pad + setup.positions.blue.row * cell + cell / 2,
				r: 3.2,
				fill: "#2563eb",
				stroke: "#bfdbfe",
				strokeWidth: 1
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("circle", {
				cx: pad + setup.positions.red.col * cell + cell / 2,
				cy: pad + setup.positions.red.row * cell + cell / 2,
				r: 3.2,
				fill: "#dc2626",
				stroke: "#fecaca",
				strokeWidth: 1
			})
		]
	});
};
var ProfileScreen = ({ profile, onUpdateProfile, onBack }) => {
	const [nameDraft, setNameDraft] = import_react$1.useState(profile.name);
	const [nameError, setNameError] = import_react$1.useState(null);
	const levelInfo = getLevelInfo(profile.xp);
	const winPct = getWinPercentage(profile);
	import_react$1.useEffect(() => {
		setNameDraft(profile.name);
	}, [profile.name]);
	const commitName = (value) => {
		const trimmed = value.trim();
		if (!trimmed) {
			setNameError("Name cannot be empty.");
			const fallback = sanitizePlayerName(profile.name, "Challenger");
			setNameDraft(fallback);
			onUpdateProfile({ name: fallback });
			return;
		}
		setNameError(null);
		const clean = sanitizePlayerName(trimmed, "Challenger");
		setNameDraft(clean);
		if (clean !== profile.name) onUpdateProfile({ name: clean });
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/65",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-lg max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl",
			style: SURFACE_STYLE,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between mb-4 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "Player Profile"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => {
							commitName(nameDraft);
							onBack();
						},
						"aria-label": "Back to menu",
						className: "w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "panel-scroll overflow-y-auto pr-1 flex flex-col gap-5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "rounded-xl border border-white/10 bg-black/25 p-4 flex flex-col gap-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(AvatarBadge, {
									avatarId: profile.avatarId,
									size: 56
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex-1 min-w-0",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "player-name-input",
											className: "block text-[11px] font-semibold text-[#c7baa9] mb-1",
											children: "Player Name"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "player-name-input",
											type: "text",
											maxLength: 18,
											value: nameDraft,
											onChange: (e) => {
												const next = e.target.value;
												setNameDraft(next);
												if (next.trim().length > 0) {
													setNameError(null);
													onUpdateProfile({ name: next.trim().slice(0, 18) });
												} else setNameError("Name cannot be empty.");
											},
											onBlur: () => commitName(nameDraft),
											onKeyDown: (e) => {
												if (e.key === "Enter") {
													commitName(nameDraft);
													e.target.blur();
												}
											},
											placeholder: "Enter your name",
											className: "w-full min-h-[42px] px-3 rounded-lg border border-[#d4a652]/35 bg-[#16120f] text-[#f8f1e5] font-display font-bold text-base focus:outline-none focus:border-[#d4a652]"
										}),
										nameError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-[11px] text-[#f87171] mt-1",
											children: nameError
										})
									]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center justify-between text-xs mb-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "font-display font-bold text-[#d4a652]",
											children: ["Level ", levelInfo.level]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "font-mono-num text-[#c7baa9]",
											children: [
												levelInfo.currentLevelXp,
												" / ",
												levelInfo.nextLevelXp,
												" XP"
											]
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "w-full h-2 rounded-full bg-white/10 overflow-hidden",
										children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "h-full rounded-full bg-[#d4a652] transition-all duration-300",
											style: { width: `${Math.round(levelInfo.progress * 100)}%` }
										})
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d4a652]/30 bg-[#d4a652]/12 shrink-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Coins, { className: "w-4 h-4 text-[#d4a652]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "font-mono-num font-bold text-sm text-[#f8f1e5]",
										children: profile.coins
									})]
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-xs font-semibold text-[#c7baa9] mb-2",
							children: "Choose Avatar"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "grid grid-cols-4 gap-2",
							children: AVATAR_OPTIONS.map((av) => {
								const active = profile.avatarId === av.id;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => onUpdateProfile({ avatarId: av.id }),
									className: `min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${active ? "border-[#d4a652] bg-[#d4a652]/18" : "border-white/10 hover:bg-white/5"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(AvatarBadge, {
										avatarId: av.id,
										size: 32
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] font-medium text-[#e5dccf] truncate max-w-full",
										children: av.label
									})]
								}, av.id);
							})
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-xs font-semibold text-[#c7baa9] mb-2",
							children: "Career Stats"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-3 gap-2 font-mono-num",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/20 p-3 text-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-xl font-bold text-[#f8f1e5]",
										children: profile.totalMatches
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[11px] text-[#a99b88] font-sans",
										children: "Matches"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/20 p-3 text-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-xl font-bold text-[#60a5fa]",
										children: profile.wins
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[11px] text-[#a99b88] font-sans",
										children: "Wins"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/20 p-3 text-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-xl font-bold text-[#f87171]",
										children: profile.losses
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[11px] text-[#a99b88] font-sans",
										children: "Losses"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/20 p-3 text-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "text-xl font-bold text-[#f8f1e5]",
										children: [winPct, "%"]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[11px] text-[#a99b88] font-sans",
										children: "Win Rate"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/20 p-3 text-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "text-xl font-bold text-[#d4a652] flex items-center justify-center gap-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Flame, { className: "w-4 h-4" }), profile.bestStreak]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[11px] text-[#a99b88] font-sans",
										children: "Best Streak"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-white/10 bg-black/20 p-3 text-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-xl font-bold text-[#34d399]",
										children: profile.tournamentWins
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[11px] text-[#a99b88] font-sans",
										children: "Trophies"
									})]
								})
							]
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between mb-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-xs font-semibold text-[#c7baa9]",
								children: "Achievements"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "text-xs font-mono-num text-[#d4a652]",
								children: [
									profile.unlockedAchievements.length,
									" / ",
									ACHIEVEMENTS.length
								]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex flex-col gap-2 pb-1",
							children: ACHIEVEMENTS.map((ach) => {
								const unlocked = profile.unlockedAchievements.includes(ach.id);
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: `rounded-xl border p-3 flex items-center gap-3 ${unlocked ? "border-[#d4a652]/45 bg-[#d4a652]/12" : "border-white/10 bg-black/20 opacity-70"}`,
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: `w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${unlocked ? "bg-[#d4a652] text-[#17120e]" : "bg-white/10 text-[#9b8e7c]"}`,
											children: unlocked ? /* @__PURE__ */ import_jsx_runtime.jsx(Award, { className: "w-5 h-5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Lock, { className: "w-4 h-4" })
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex-1 min-w-0",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "font-display font-bold text-sm text-[#f8f1e5] truncate",
													children: ach.title
												}), unlocked && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "text-[10px] font-semibold text-[#34d399] shrink-0",
													children: "Unlocked"
												})]
											}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-xs text-[#c7baa9] leading-snug",
												children: ach.description
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-right font-mono-num text-[11px] shrink-0",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "text-[#d4a652]",
												children: [
													"+",
													ach.xpBonus,
													" XP"
												]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "text-[#e5dccf]",
												children: [
													"+",
													ach.coinBonus,
													"c"
												]
											})]
										})
									]
								}, ach.id);
							})
						})] })
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onBack,
					className: "mt-4 w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0",
					children: "Save & Close"
				})
			]
		})
	});
};
var DailyChallengesScreen = ({ challenges, completedIds, onStartChallenge, onBack }) => {
	const dateKey = challenges[0]?.dateKey ?? "";
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/65",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-lg max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl",
			style: SURFACE_STYLE,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between mb-1 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "Daily Challenges"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onBack,
						"aria-label": "Back to menu",
						className: "w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "text-xs text-[#c7baa9] mb-4 shrink-0 font-mono-num",
					children: [
						dateKey,
						" · ",
						completedIds.length,
						" / ",
						challenges.length,
						" completed today"
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "panel-scroll overflow-y-auto pr-1 flex flex-col gap-3",
					children: challenges.map((ch) => {
						const done = completedIds.includes(ch.id);
						const diffColor = ch.difficulty === "easy" ? "text-[#34d399]" : ch.difficulty === "medium" ? "text-[#fbbf24]" : "text-[#f87171]";
						return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: `rounded-xl border p-3.5 flex flex-col gap-3 ${done ? "border-[#34d399]/40 bg-[#065f46]/15" : "border-white/12 bg-black/25"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(MiniBoardPreview, { setup: ch.setup }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex-1 min-w-0",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "font-display font-bold text-base text-[#f8f1e5] truncate",
												children: ch.title
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: `text-[11px] font-bold uppercase shrink-0 ${diffColor}`,
												children: DIFF_LABELS[ch.difficulty]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-[#c7baa9] mt-0.5 leading-snug",
											children: ch.description
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center gap-3 mt-2 text-xs font-mono-num",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "text-[#d4a652]",
													children: [
														"+",
														ch.xpReward,
														" XP"
													]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "text-[#e5dccf]",
													children: [
														"+",
														ch.coinReward,
														" Coins"
													]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "text-[#a99b88]",
													children: [ch.setup.wallsLeft.blue, "w each"]
												})
											]
										})
									]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onStartChallenge(ch),
								className: `w-full min-h-[44px] rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${done ? "border border-[#34d399]/50 text-[#34d399] hover:bg-[#34d399]/10" : "bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e]"}`,
								children: done ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Completed · Replay" })] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Play Challenge" })] })
							})]
						}, ch.id);
					})
				})
			]
		})
	});
};
var TournamentSetupScreen = ({ activeTournament, onResumeTournament, onAbandonTournament, onStartLocal, onStartAI, onBack }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/65",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-md max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl",
			style: SURFACE_STYLE,
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between mb-4 shrink-0",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trophy, { className: "w-6 h-6 text-[#d4a652]" }), /* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "Tournament Mode"
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onBack,
					"aria-label": "Back to menu",
					className: "w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "panel-scroll overflow-y-auto pr-1 flex flex-col gap-4",
				children: [
					activeTournament && activeTournament.champion === null && onResumeTournament && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "rounded-xl border border-[#d4a652]/55 bg-[#d4a652]/14 p-4",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between gap-2 mb-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-display font-bold text-sm text-[#f8f1e5]",
									children: ["Resume ", activeTournament.type === "ai" ? "AI Gauntlet" : "Local Tournament"]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "text-xs font-mono-num font-bold text-[#d4a652]",
									children: [
										activeTournament.scores.blue,
										"–",
										activeTournament.scores.red
									]
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-xs text-[#e5dccf]/85 mb-3",
								children: [
									"Round ",
									activeTournament.currentRound,
									" of ",
									activeTournament.totalRounds,
									" ready to continue."
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: onResumeTournament,
									className: "flex-1 min-h-[42px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer transition",
									children: ["Resume Round ", activeTournament.currentRound]
								}), onAbandonTournament && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: onAbandonTournament,
									className: "min-h-[42px] px-3.5 rounded-xl border border-white/15 hover:bg-white/10 text-[#c7baa9] text-xs font-medium cursor-pointer transition",
									children: "Discard"
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "rounded-xl border border-[#60a5fa]/35 bg-[#2563eb]/10 p-4",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2.5 mb-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Users, { className: "w-5 h-5 text-[#60a5fa]" }), /* @__PURE__ */ import_jsx_runtime.jsx("h3", {
									className: "font-display font-bold text-lg text-[#f8f1e5]",
									children: "Local Tournament"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] mb-3",
								children: "Head-to-head series on one device. First to clinch the majority wins the trophy."
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-2.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => onStartLocal(3),
									className: "min-h-[46px] rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white font-display font-bold text-sm cursor-pointer transition",
									children: "Best of 3"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => onStartLocal(5),
									className: "min-h-[46px] rounded-xl border border-[#60a5fa]/50 hover:bg-[#2563eb]/25 text-[#dbeafe] font-display font-bold text-sm cursor-pointer transition",
									children: "Best of 5"
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "rounded-xl border border-[#f87171]/35 bg-[#dc2626]/10 p-4",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2.5 mb-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Cpu, { className: "w-5 h-5 text-[#f87171]" }), /* @__PURE__ */ import_jsx_runtime.jsx("h3", {
									className: "font-display font-bold text-lg text-[#f8f1e5]",
									children: "AI Gauntlet"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#c7baa9] mb-3",
								children: "Face escalating AI opponents across consecutive rounds. Bonus XP & coins for the champion."
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-2.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => onStartAI(3),
									className: "min-h-[46px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer transition",
									children: "3 Rounds"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => onStartAI(4),
									className: "min-h-[46px] rounded-xl border border-[#d4a652]/60 hover:bg-[#d4a652]/18 text-[#f8f1e5] font-display font-bold text-sm cursor-pointer transition",
									children: "4 Rounds (Pro)"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-[11px] text-[#c7baa9]/80 mt-2",
								children: "3 Rounds: Easy → Medium → Hard · 4 Rounds: adds Expert finale"
							})
						]
					})
				]
			})]
		})
	});
};
var TournamentResultScreen = ({ tournament, lastReward, onNextRound, onNewTournament, onMainMenu }) => {
	const isFinished = tournament.champion !== null;
	const championIsBlue = tournament.champion === "blue";
	const nextDiff = !isFinished ? getTournamentRoundDifficulty(tournament) : void 0;
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/65",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-md max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/45 p-6 shadow-2xl text-center",
			style: SURFACE_STYLE,
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: `w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-3 shrink-0 ${isFinished ? championIsBlue ? "bg-[#d4a652]/25 text-[#d4a652]" : "bg-[#dc2626]/25 text-[#f87171]" : "bg-[#2563eb]/20 text-[#60a5fa]"}`,
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Trophy, { className: "w-9 h-9" })
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
					className: "font-display text-2xl sm:text-3xl font-extrabold text-[#f8f1e5]",
					children: isFinished ? championIsBlue ? tournament.type === "ai" ? "Tournament Champion!" : "Blue Wins Trophy!" : tournament.type === "ai" ? "AI Wins Tournament" : "Red Wins Trophy!" : `Round ${tournament.results.length} Complete`
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "grid grid-cols-3 items-center gap-2 rounded-xl border border-white/10 bg-black/30 py-3 px-4 my-4 font-mono-num",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-2xl font-bold text-[#60a5fa]",
							children: tournament.scores.blue
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-[11px] font-sans text-[#c7baa9]",
							children: tournament.type === "ai" ? "You" : "Blue"
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-xs font-sans text-[#9b8e7c]",
							children: isFinished ? "Final Score" : `of ${tournament.totalRounds} Rounds`
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-2xl font-bold text-[#f87171]",
							children: tournament.scores.red
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "text-[11px] font-sans text-[#c7baa9]",
							children: tournament.type === "ai" ? "AI" : "Red"
						})] })
					]
				}),
				lastReward && !lastReward.duplicatePrevented && lastReward.xpEarned > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "rounded-xl border border-[#d4a652]/30 bg-[#d4a652]/10 px-4 py-2.5 mb-3 flex items-center justify-center gap-4 text-xs font-mono-num",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-[#d4a652] font-bold",
							children: [
								"+",
								lastReward.xpEarned,
								" XP"
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-[#f8f1e5] font-bold",
							children: [
								"+",
								lastReward.coinsEarned,
								" Coins"
							]
						}),
						lastReward.leveledUp && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-[#34d399] font-sans font-bold",
							children: [
								"Level ",
								lastReward.newLevel,
								"!"
							]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "panel-scroll overflow-y-auto flex flex-col gap-1.5 mb-4 text-left max-h-[160px]",
					children: tournament.results.map((r) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between px-3 py-2 rounded-lg bg-black/25 border border-white/8 text-xs",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-[#e5dccf] font-medium truncate",
							children: r.label
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "font-mono-num text-[#a99b88]",
								children: [r.moves, " moves"]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: `font-bold ${r.winner === "blue" ? "text-[#60a5fa]" : "text-[#f87171]"}`,
								children: r.winner === "blue" ? "Blue" : tournament.type === "ai" ? "AI" : "Red"
							})]
						})]
					}, r.roundNumber))
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex flex-col gap-2.5 shrink-0",
					children: [!isFinished ? /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onNextRound,
						className: "w-full min-h-[50px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4.5 h-4.5 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							"Start Round ",
							tournament.currentRound,
							nextDiff ? ` (${DIFF_LABELS[nextDiff]})` : ""
						] })]
					}) : /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onNewTournament,
						className: "w-full min-h-[50px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4.5 h-4.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "New Tournament" })]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onMainMenu,
						className: "w-full min-h-[46px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm cursor-pointer",
						children: "Main Menu"
					})]
				})
			]
		})
	});
};
var ReplaysScreen = ({ replays, onPlayReplay, onDeleteReplay, onBack }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/65",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "animate-modal-in w-full max-w-lg max-h-[min(88vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl",
			style: SURFACE_STYLE,
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between mb-4 shrink-0",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(History, { className: "w-5 h-5 text-[#d4a652]" }), /* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-display text-2xl font-bold text-[#f8f1e5]",
						children: "Match Replays"
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onBack,
					"aria-label": "Back to menu",
					className: "w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-5 h-5" })
				})]
			}), replays.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "py-12 text-center text-[#c7baa9] text-sm",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(History, { className: "w-10 h-10 mx-auto mb-3 text-[#7a6d5d]" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: "No completed matches recorded yet." }),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs text-[#9b8e7c] mt-1",
						children: "Finish any match to review it move by move."
					})
				]
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "panel-scroll overflow-y-auto pr-1 flex flex-col gap-2.5",
				children: replays.map((rp) => {
					const dateStr = new Date(rp.createdAt).toLocaleDateString(void 0, {
						month: "short",
						day: "numeric"
					});
					const winnerLabel = rp.winner === "blue" ? "Blue Won" : rp.aiDifficulty ? "AI Won" : "Red Won";
					return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "rounded-xl border border-white/12 bg-black/25 p-3.5 flex items-center gap-3",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex-1 min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "font-display font-bold text-sm sm:text-base text-[#f8f1e5] truncate",
									children: rp.label
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2 text-xs mt-0.5 font-mono-num",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `font-semibold font-sans ${rp.winner === "blue" ? "text-[#60a5fa]" : "text-[#f87171]"}`,
											children: winnerLabel
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[#7a6d5d]",
											children: "·"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "text-[#c7baa9]",
											children: [rp.turnCount, " moves"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[#7a6d5d]",
											children: "·"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[#a99b88] font-sans",
											children: dateStr
										})
									]
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => onPlayReplay(rp),
								"aria-label": `Play replay ${rp.label}`,
								className: "min-h-[42px] px-3.5 rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-3.5 h-3.5 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Watch" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onDeleteReplay(rp.id),
								"aria-label": `Delete replay ${rp.label}`,
								className: "min-h-[42px] min-w-[42px] rounded-xl border border-white/12 hover:bg-[#dc2626]/20 text-[#c7baa9] hover:text-[#fca5a5] flex items-center justify-center cursor-pointer shrink-0",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
							})
						]
					}, rp.id);
				})
			})]
		})
	});
};
var ReplayHud = ({ replay, step, state, playing, speed, onTogglePlay, onStepBack, onStepForward, onRestart, onToggleSpeed, onExit, cameraLocked = false, onZoomIn, onZoomOut, onToggleCameraLock, onResetCamera }) => {
	const showCameraControls = Boolean(onZoomIn && onZoomOut && onToggleCameraLock && onResetCamera);
	const total = replay.moves.length;
	const pct = total === 0 ? 0 : Math.round(step / total * 100);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-20 pointer-events-none flex flex-col justify-between",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "safe-replay-top w-full flex flex-col gap-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "w-full flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "pointer-events-auto rounded-xl border border-[#d4a652]/30 px-3.5 py-2 shadow-lg",
						style: SURFACE_STYLE,
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] font-bold uppercase tracking-wide text-[#d4a652]",
									children: "Replay"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#7a6d5d]",
									children: "·"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-display font-bold text-sm text-[#f8f1e5]",
									children: replay.label
								})
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-xs font-mono-num text-[#c7baa9] mt-0.5",
							children: [
								"Move ",
								step,
								" / ",
								total,
								step === total && state.winner ? ` · ${state.winner === "blue" ? "Blue" : replay.mode === "ai" || replay.mode === "daily" || replay.mode === "tournament_ai" ? "AI" : "Red"} Wins` : ` · ${state.turn === "blue" ? "Blue" : "Red"} to move`
							]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onExit,
						"aria-label": "Exit replay",
						className: "pointer-events-auto min-h-[44px] px-3.5 rounded-xl border border-[#d4a652]/30 text-[#f5efe6] hover:bg-[#2a211b] flex items-center gap-1.5 text-sm font-semibold cursor-pointer shadow-lg",
						style: SURFACE_STYLE,
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Exit" })]
					})]
				}), showCameraControls && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex md:hidden [@media(max-height:500px)]:hidden justify-end",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(CameraControls, {
						orientation: "horizontal",
						cameraLocked,
						onZoomIn,
						onZoomOut,
						onToggleLock: onToggleCameraLock,
						onResetCamera
					})
				})]
			}),
			showCameraControls && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "hidden md:flex [@media(max-height:500px)]:flex fixed safe-edge-right top-1/2 -translate-y-1/2 z-20 pointer-events-none",
				children: /* @__PURE__ */ import_jsx_runtime.jsx(CameraControls, {
					orientation: "vertical",
					cameraLocked,
					onZoomIn,
					onZoomOut,
					onToggleLock: onToggleCameraLock,
					onResetCamera
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "safe-replay-bottom w-full flex flex-col items-center gap-2",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "pointer-events-auto w-full max-w-sm rounded-2xl border border-[#d4a652]/30 p-3 shadow-2xl",
					style: SURFACE_STYLE,
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-3",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "h-full rounded-full bg-[#d4a652] transition-all duration-150",
							style: { width: `${pct}%` }
						})
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between gap-1.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onRestart,
								"aria-label": "Restart replay",
								className: "min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 cursor-pointer",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(SkipBack, { className: "w-4.5 h-4.5" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								disabled: step <= 0,
								onClick: onStepBack,
								"aria-label": "Previous move",
								className: "min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 disabled:opacity-35 cursor-pointer",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronLeft, { className: "w-5 h-5" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onTogglePlay,
								"aria-label": playing ? "Pause replay" : "Play replay",
								className: "min-h-[46px] px-5 rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer",
								children: playing ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-4 h-4 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Pause" })] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4 fill-current" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: step >= total ? "Replay" : "Play" })] })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								disabled: step >= total,
								onClick: onStepForward,
								"aria-label": "Next move",
								className: "min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 disabled:opacity-35 cursor-pointer",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronRight, { className: "w-5 h-5" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: onToggleSpeed,
								"aria-label": "Toggle playback speed",
								className: "min-h-[44px] min-w-[44px] rounded-xl border border-white/15 hover:bg-white/10 text-[#d4a652] font-mono-num font-bold text-xs cursor-pointer",
								children: [speed, "×"]
							})
						]
					})]
				})
			})
		]
	});
};
// src/audio/soundEngine.ts
/**
* Zero-dependency Web Audio API procedural sound synthesizer & ambient music loop.
* Produces tactile wooden/marble board-game clicks, wall thuds, chimes, and victory fanfare.
*/
var SoundEngine = class {
	constructor() {
		this.ctx = null;
		this.sfxEnabled = true;
		this.musicEnabled = false;
		this.musicGain = null;
		this.musicTimer = null;
		this.stepIdx = 0;
		this.isBackgrounded = false;
		this.lifecycleBound = false;
		this.handleVisibilityChange = () => {
			if (typeof document === "undefined") return;
			if (document.visibilityState === "hidden") this.enterBackground();
			else this.leaveBackground();
		};
		this.handlePageHide = () => {
			this.enterBackground();
		};
		this.handlePageShow = () => {
			this.leaveBackground();
		};
	}
	bindLifecycle() {
		if (this.lifecycleBound || typeof window === "undefined" || typeof document === "undefined") return;
		this.lifecycleBound = true;
		document.addEventListener("visibilitychange", this.handleVisibilityChange);
		window.addEventListener("pagehide", this.handlePageHide);
		window.addEventListener("pageshow", this.handlePageShow);
	}
	unbindLifecycle() {
		if (!this.lifecycleBound || typeof window === "undefined" || typeof document === "undefined") return;
		this.lifecycleBound = false;
		document.removeEventListener("visibilitychange", this.handleVisibilityChange);
		window.removeEventListener("pagehide", this.handlePageHide);
		window.removeEventListener("pageshow", this.handlePageShow);
	}
	enterBackground() {
		this.isBackgrounded = true;
		this.stopMusic();
		if (this.ctx && this.ctx.state === "running") this.ctx.suspend().catch(() => {});
	}
	leaveBackground() {
		this.isBackgrounded = false;
		if (this.musicEnabled && this.ctx && this.ctx.state === "suspended") this.ctx.resume().then(() => {
			if (!this.isBackgrounded && this.musicEnabled && this.ctx?.state === "running") this.startMusicLoop();
		}).catch(() => {});
		else if (this.musicEnabled && this.ctx?.state === "running") this.startMusicLoop();
	}
	ensureContext() {
		if (typeof window === "undefined") return null;
		this.bindLifecycle();
		if (!this.ctx) {
			const AC = window.AudioContext || window.webkitAudioContext;
			if (!AC) return null;
			try {
				this.ctx = new AC();
			} catch {
				return null;
			}
		}
		if (this.ctx.state === "suspended" && !this.isBackgrounded) this.ctx.resume().then(() => {
			if (!this.isBackgrounded && this.musicEnabled && this.ctx?.state === "running") this.startMusicLoop();
		}).catch(() => {});
		return this.ctx;
	}
	unlock() {
		this.bindLifecycle();
		if (this.sfxEnabled || this.musicEnabled) {
			const ctx = this.ensureContext();
			if (ctx && this.musicEnabled && ctx.state === "running" && !this.isBackgrounded) this.startMusicLoop();
		}
	}
	setConfig(sfxEnabled, musicEnabled) {
		this.bindLifecycle();
		this.sfxEnabled = sfxEnabled;
		const prevMusic = this.musicEnabled;
		this.musicEnabled = musicEnabled;
		if (musicEnabled && !prevMusic) {
			if (this.ctx && this.ctx.state === "running" && !this.isBackgrounded) this.startMusicLoop();
		} else if (!musicEnabled && prevMusic) this.stopMusic();
	}
	playMove(isJump = false) {
		if (!this.sfxEnabled) return;
		const ctx = this.ensureContext();
		if (!ctx) return;
		const now = ctx.currentTime;
		const pitchVar = .96 + Math.random() * .08;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "triangle";
		const base = isJump ? 290 : 220;
		osc.frequency.setValueAtTime(base * 1.4 * pitchVar, now);
		osc.frequency.exponentialRampToValueAtTime(base * .55 * pitchVar, now + .09);
		gain.gain.setValueAtTime(.001, now);
		gain.gain.linearRampToValueAtTime(.22, now + .008);
		gain.gain.exponentialRampToValueAtTime(.001, now + .13);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .14);
		if (isJump) {
			const chime = ctx.createOscillator();
			const cGain = ctx.createGain();
			chime.type = "sine";
			chime.frequency.setValueAtTime(587 * pitchVar, now + .03);
			chime.frequency.exponentialRampToValueAtTime(880 * pitchVar, now + .12);
			cGain.gain.setValueAtTime(.001, now + .03);
			cGain.gain.linearRampToValueAtTime(.08, now + .05);
			cGain.gain.exponentialRampToValueAtTime(.001, now + .22);
			chime.connect(cGain);
			cGain.connect(ctx.destination);
			chime.start(now + .03);
			chime.stop(now + .23);
		}
	}
	playWallPlace() {
		if (!this.sfxEnabled) return;
		const ctx = this.ensureContext();
		if (!ctx) return;
		const now = ctx.currentTime;
		const pitchVar = .95 + Math.random() * .1;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sine";
		osc.frequency.setValueAtTime(165 * pitchVar, now);
		osc.frequency.exponentialRampToValueAtTime(68 * pitchVar, now + .14);
		gain.gain.setValueAtTime(.001, now);
		gain.gain.linearRampToValueAtTime(.28, now + .01);
		gain.gain.exponentialRampToValueAtTime(.001, now + .18);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .19);
		const click = ctx.createOscillator();
		const cGain = ctx.createGain();
		click.type = "square";
		click.frequency.setValueAtTime(420 * pitchVar, now);
		click.frequency.exponentialRampToValueAtTime(190 * pitchVar, now + .04);
		const filter = ctx.createBiquadFilter();
		filter.type = "bandpass";
		filter.frequency.value = 800;
		cGain.gain.setValueAtTime(.08, now);
		cGain.gain.exponentialRampToValueAtTime(.001, now + .05);
		click.connect(filter);
		filter.connect(cGain);
		cGain.connect(ctx.destination);
		click.start(now);
		click.stop(now + .06);
	}
	playInvalid() {
		if (!this.sfxEnabled) return;
		const ctx = this.ensureContext();
		if (!ctx) return;
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sawtooth";
		const filter = ctx.createBiquadFilter();
		filter.type = "lowpass";
		filter.frequency.value = 480;
		osc.frequency.setValueAtTime(155, now);
		osc.frequency.linearRampToValueAtTime(125, now + .14);
		gain.gain.setValueAtTime(.001, now);
		gain.gain.linearRampToValueAtTime(.11, now + .015);
		gain.gain.exponentialRampToValueAtTime(.001, now + .18);
		osc.connect(filter);
		filter.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .19);
	}
	playUiClick() {
		if (!this.sfxEnabled) return;
		const ctx = this.ensureContext();
		if (!ctx) return;
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sine";
		osc.frequency.setValueAtTime(520, now);
		osc.frequency.exponentialRampToValueAtTime(340, now + .045);
		gain.gain.setValueAtTime(.07, now);
		gain.gain.exponentialRampToValueAtTime(.001, now + .055);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .06);
	}
	playVictory() {
		if (!this.sfxEnabled) return;
		const ctx = this.ensureContext();
		if (!ctx) return;
		const now = ctx.currentTime;
		[
			392,
			493.88,
			587.33,
			783.99
		].forEach((freq, i) => {
			const t = now + i * .11;
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "triangle";
			osc.frequency.setValueAtTime(freq, t);
			gain.gain.setValueAtTime(.001, t);
			gain.gain.linearRampToValueAtTime(.15, t + .025);
			gain.gain.exponentialRampToValueAtTime(.001, t + .72);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(t);
			osc.stop(t + .74);
		});
	}
	startMusicLoop() {
		if (this.musicTimer !== null || this.isBackgrounded || !this.musicEnabled) return;
		const ctx = this.ctx;
		if (!ctx || ctx.state !== "running") return;
		if (!this.musicGain) {
			this.musicGain = ctx.createGain();
			this.musicGain.gain.value = .045;
			this.musicGain.connect(ctx.destination);
		}
		const progression = [
			220,
			261.63,
			329.63,
			392,
			196,
			246.94,
			293.66,
			392,
			174.61,
			220,
			261.63,
			349.23,
			164.81,
			196,
			246.94,
			329.63
		];
		const playNote = () => {
			if (!this.musicEnabled || this.isBackgrounded || !this.ctx || this.ctx.state !== "running" || !this.musicGain) return;
			const now = this.ctx.currentTime;
			const freq = progression[this.stepIdx % progression.length];
			this.stepIdx++;
			const osc = this.ctx.createOscillator();
			const filter = this.ctx.createBiquadFilter();
			const env = this.ctx.createGain();
			osc.type = "sine";
			osc.frequency.setValueAtTime(freq, now);
			filter.type = "lowpass";
			filter.frequency.value = 900;
			env.gain.setValueAtTime(.001, now);
			env.gain.linearRampToValueAtTime(.7, now + .14);
			env.gain.exponentialRampToValueAtTime(.001, now + 1.35);
			osc.connect(filter);
			filter.connect(env);
			env.connect(this.musicGain);
			osc.start(now);
			osc.stop(now + 1.4);
		};
		playNote();
		this.musicTimer = window.setInterval(playNote, 780);
	}
	stopMusic() {
		if (this.musicTimer !== null) {
			clearInterval(this.musicTimer);
			this.musicTimer = null;
		}
		if (this.musicGain) {
			try {
				this.musicGain.disconnect();
			} catch {}
			this.musicGain = null;
		}
	}
	dispose() {
		this.stopMusic();
		this.unbindLifecycle();
		if (this.ctx) {
			this.ctx.close().catch(() => {});
			this.ctx = null;
		}
	}
};
var soundEngine = new SoundEngine();
// src/game/backNavigation.ts
function safeOverlayReturnTarget(screen, returnScreen) {
	if (returnScreen === screen || returnScreen === "replaying") return "menu";
	return returnScreen;
}
/**
* Pure priority resolver for Android hardware Back Button and gesture navigation.
*
* Priority order:
* 1. Close open Legal document modal (Privacy Policy / Terms of Service).
* 2. Dismiss any open confirmation dialog without confirming destructive actions.
* 3. Return from dismissible overlays (Settings, How To Play, Profile, Daily Challenges,
*    Replays, Tournament Setup/Result, Mode Select, AI Difficulty, Winner, Pause).
* 4. Pause active gameplay and show the existing Pause Menu (never discards match state).
* 5. Exit active replay back to the previous screen (Replays or Winner).
* 6. On Main Menu with no open overlay/dialog, allow normal Android app exit.
*/
function resolveBackNavigation(input) {
	const { screen, returnScreen, hasLegalModalOpen = false, hasConfirmationDialogOpen = false } = input;
	if (hasLegalModalOpen) return { type: "close_legal_modal" };
	if (hasConfirmationDialogOpen) return { type: "dismiss_confirmation" };
	switch (screen) {
		case "settings":
		case "how_to_play": return {
			type: "navigate",
			target: safeOverlayReturnTarget(screen, returnScreen)
		};
		case "mode_select":
		case "ai_difficulty":
		case "profile":
		case "daily_challenges":
		case "tournament_setup":
		case "replays":
		case "winner":
		case "tournament_result": return {
			type: "navigate",
			target: "menu"
		};
		case "paused": return { type: "resume_game" };
		case "playing": return { type: "pause_game" };
		case "replaying": return {
			type: "exit_replay",
			target: returnScreen === "replaying" ? "menu" : returnScreen
		};
		case "menu": return { type: "exit_app" };
	}
}
// src/App.tsx
var SETTINGS_STORAGE_KEY = "maze-master-settings-v1";
var VALID_THEMES = /* @__PURE__ */ new Set([
	"walnut",
	"obsidian",
	"jungle",
	"ice",
	"lava",
	"galaxy"
]);
var VALID_PRESETS = /* @__PURE__ */ new Set([
	"iso",
	"top",
	"player"
]);
function loadSettings() {
	try {
		const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
		if (!raw) return DEFAULT_SETTINGS;
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return DEFAULT_SETTINGS;
		return {
			sfxEnabled: typeof parsed.sfxEnabled === "boolean" ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
			musicEnabled: typeof parsed.musicEnabled === "boolean" ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
			theme: typeof parsed.theme === "string" && VALID_THEMES.has(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
			cameraPreset: typeof parsed.cameraPreset === "string" && VALID_PRESETS.has(parsed.cameraPreset) ? parsed.cameraPreset : DEFAULT_SETTINGS.cameraPreset,
			showLegalMoves: typeof parsed.showLegalMoves === "boolean" ? parsed.showLegalMoves : DEFAULT_SETTINGS.showLegalMoves,
			showPathHint: typeof parsed.showPathHint === "boolean" ? parsed.showPathHint : DEFAULT_SETTINGS.showPathHint
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}
function makeMatchId() {
	return `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
function isAiControlledMode(mode) {
	return mode === "ai" || mode === "daily" || mode === "tournament_ai";
}
function App() {
	const [screen, setScreen] = import_react$1.useState(() => {
		if (typeof window !== "undefined") {
			if (new URLSearchParams(window.location.search).get("autostart") === "1") return "playing";
		}
		return "menu";
	});
	const [returnScreen, setReturnScreen] = import_react$1.useState("menu");
	const [activeLegalDoc, setActiveLegalDoc] = import_react$1.useState(null);
	const [gameMode, setGameMode] = import_react$1.useState("local");
	const [aiDifficulty, setAiDifficulty] = import_react$1.useState("medium");
	const [gameState, setGameState] = import_react$1.useState(() => createInitialGameState());
	const [inputMode, setInputMode] = import_react$1.useState("move");
	const [settings, setSettings] = import_react$1.useState(() => loadSettings());
	const [aiThinking, setAiThinking] = import_react$1.useState(false);
	const [toastMessage, setToastMessage] = import_react$1.useState(null);
	const [cameraResetNonce, setCameraResetNonce] = import_react$1.useState(0);
	const [cameraLocked, setCameraLocked] = import_react$1.useState(false);
	const [cameraZoomCommand, setCameraZoomCommand] = import_react$1.useState(null);
	const [profile, setProfile] = import_react$1.useState(() => loadProfile());
	const [replays, setReplays] = import_react$1.useState(() => loadReplays());
	const [currentMatchId, setCurrentMatchId] = import_react$1.useState(() => makeMatchId());
	const [currentInitialSetup, setCurrentInitialSetup] = import_react$1.useState(() => createDefaultInitialSetup());
	const [activeChallenge, setActiveChallenge] = import_react$1.useState(null);
	const [tournament, setTournament] = import_react$1.useState(() => loadTournament());
	const [lastReward, setLastReward] = import_react$1.useState(null);
	const [lastReplay, setLastReplay] = import_react$1.useState(null);
	const [smartHint, setSmartHint] = import_react$1.useState(null);
	const [pendingWall, setPendingWall] = import_react$1.useState(null);
	const [activeReplay, setActiveReplay] = import_react$1.useState(null);
	const [replayStep, setReplayStep] = import_react$1.useState(0);
	const [replayPlaying, setReplayPlaying] = import_react$1.useState(false);
	const [replaySpeed, setReplaySpeed] = import_react$1.useState(1);
	const todayKey = import_react$1.useMemo(() => getTodayDateKey(), []);
	const dailyChallenges = import_react$1.useMemo(() => getDailyChallenges(todayKey), [todayKey]);
	const toastTimerRef = import_react$1.useRef(null);
	const aiTimerRef = import_react$1.useRef(null);
	const winnerTimerRef = import_react$1.useRef(null);
	const finalizedMatchRef = import_react$1.useRef(null);
	const gameStateRef = import_react$1.useRef(gameState);
	gameStateRef.current = gameState;
	const profileRef = import_react$1.useRef(profile);
	profileRef.current = profile;
	const tournamentRef = import_react$1.useRef(tournament);
	tournamentRef.current = tournament;
	const cameraLockedRef = import_react$1.useRef(cameraLocked);
	cameraLockedRef.current = cameraLocked;
	const screenRef = import_react$1.useRef(screen);
	screenRef.current = screen;
	const returnScreenRef = import_react$1.useRef(returnScreen);
	returnScreenRef.current = returnScreen;
	const activeLegalDocRef = import_react$1.useRef(activeLegalDoc);
	activeLegalDocRef.current = activeLegalDoc;
	const hintAdPendingRef = import_react$1.useRef(false);
	const showToast = import_react$1.useCallback((msg) => {
		setToastMessage(msg);
		if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
		toastTimerRef.current = window.setTimeout(() => {
			setToastMessage(null);
		}, 2400);
	}, []);
	import_react$1.useEffect(() => {
		try {
			localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
		} catch {}
		soundEngine.setConfig(settings.sfxEnabled, settings.musicEnabled);
	}, [settings]);
	import_react$1.useEffect(() => {
		saveProfile(profile);
	}, [profile]);
	import_react$1.useEffect(() => {
		saveReplays(replays);
	}, [replays]);
	import_react$1.useEffect(() => {
		saveTournament(tournament);
	}, [tournament]);
	import_react$1.useEffect(() => {
		if (screen === "playing" || screen === "replaying") document.body.dataset.state = "playing";
		else if (screen === "paused") document.body.dataset.state = "paused";
		else if (screen === "winner" || screen === "tournament_result") document.body.dataset.state = "gameover";
		else document.body.dataset.state = "title";
	}, [screen]);
	import_react$1.useEffect(() => {
		const unlock = () => soundEngine.unlock();
		window.addEventListener("pointerdown", unlock, { once: true });
		return () => window.removeEventListener("pointerdown", unlock);
	}, []);
	import_react$1.useEffect(() => {
		adMobService.initialize();
	}, []);
	import_react$1.useEffect(() => {
		return () => {
			if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
			if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
			if (winnerTimerRef.current !== null) window.clearTimeout(winnerTimerRef.current);
		};
	}, []);
	const clearTimers = import_react$1.useCallback(() => {
		if (aiTimerRef.current !== null) {
			window.clearTimeout(aiTimerRef.current);
			aiTimerRef.current = null;
		}
		if (winnerTimerRef.current !== null) {
			window.clearTimeout(winnerTimerRef.current);
			winnerTimerRef.current = null;
		}
		setAiThinking(false);
	}, []);
	import_react$1.useEffect(() => {
		if (screen !== "settings" && activeLegalDoc !== null) setActiveLegalDoc(null);
	}, [screen, activeLegalDoc]);
	import_react$1.useEffect(() => {
		if (!isAndroidNative()) return;
		let disposed = false;
		let listenerHandle = null;
		const handleBackButton = () => {
			const currentScreen = screenRef.current;
			const action = resolveBackNavigation({
				screen: currentScreen,
				returnScreen: returnScreenRef.current,
				hasLegalModalOpen: currentScreen === "settings" && activeLegalDocRef.current !== null
			});
			switch (action.type) {
				case "close_legal_modal":
					soundEngine.playUiClick();
					setActiveLegalDoc(null);
					return;
				case "dismiss_confirmation":
					soundEngine.playUiClick();
					return;
				case "resume_game":
					soundEngine.playUiClick();
					setScreen("playing");
					return;
				case "pause_game":
					soundEngine.playUiClick();
					setScreen("paused");
					return;
				case "exit_replay":
					soundEngine.playUiClick();
					setReplayPlaying(false);
					setScreen(action.target);
					return;
				case "navigate":
					soundEngine.playUiClick();
					if (currentScreen === "winner") clearTimers();
					else if (currentScreen === "tournament_result") {
						clearTimers();
						const currentTournament = tournamentRef.current;
						if (currentTournament && currentTournament.champion !== null) {
							clearSavedTournament();
							tournamentRef.current = null;
							setTournament(null);
						}
					}
					setScreen(action.target);
					return;
				case "exit_app":
					App$1.exitApp();
					return;
			}
		};
		App$1.addListener("backButton", handleBackButton).then((handle) => {
			if (disposed) {
				handle.remove();
				return;
			}
			listenerHandle = handle;
		}).catch((err) => {
			console.warn("[MAZE_MASTER][Nav] Failed to register backButton listener", err);
		});
		return () => {
			disposed = true;
			if (listenerHandle) {
				listenerHandle.remove();
				listenerHandle = null;
			}
		};
	}, [clearTimers]);
	const finalizeCompletedMatch = import_react$1.useCallback((finalState, mode, diff, matchId, setup, challenge) => {
		if (finalState.winner === null || finalizedMatchRef.current === matchId) return;
		finalizedMatchRef.current = matchId;
		setSmartHint(null);
		let nextTournament = null;
		let isChampionWin = false;
		const activeT = tournamentRef.current;
		if ((mode === "tournament_local" || mode === "tournament_ai") && activeT) {
			nextTournament = recordTournamentRound(activeT, finalState.winner, finalState.turnCount);
			tournamentRef.current = nextTournament;
			setTournament(nextTournament);
			isChampionWin = nextTournament.champion === "blue";
		}
		const customLabel = mode === "daily" && challenge ? `Daily · ${challenge.title}` : (mode === "tournament_local" || mode === "tournament_ai") && activeT ? `${activeT.type === "ai" ? "AI" : "Local"} Tournament R${activeT.currentRound}` : void 0;
		const replay = buildReplayFromGameState(matchId, finalState, mode, setup, isAiControlledMode(mode) ? diff : void 0, customLabel);
		setLastReplay(replay);
		setReplays((prev) => prependReplay(prev, replay));
		const wallsPlacedByBlue = finalState.history.filter((h) => h.player === "blue" && h.action.type === "wall").length;
		const { profile: updatedProfile, reward } = recordMatchOutcome(profileRef.current, {
			matchId,
			mode,
			winner: finalState.winner,
			wallsPlacedByBlue,
			aiDifficulty: isAiControlledMode(mode) ? diff : void 0,
			dailyReward: mode === "daily" && challenge ? {
				dateKey: challenge.dateKey,
				challengeId: challenge.id,
				xp: challenge.xpReward,
				coins: challenge.coinReward
			} : void 0,
			tournamentChampionBonus: isChampionWin
		});
		setProfile(updatedProfile);
		setLastReward(reward);
		soundEngine.playVictory();
		const targetScreen = mode === "tournament_local" || mode === "tournament_ai" ? "tournament_result" : "winner";
		if (winnerTimerRef.current !== null) window.clearTimeout(winnerTimerRef.current);
		winnerTimerRef.current = window.setTimeout(() => {
			setScreen(targetScreen);
			adMobService.maybeShowInterstitialOnMatchEnd();
		}, 650);
	}, []);
	const startNewMatch = import_react$1.useCallback((mode, opts) => {
		clearTimers();
		soundEngine.unlock();
		soundEngine.playUiClick();
		const nextDiff = opts?.diff ?? aiDifficulty;
		const challenge = mode === "daily" ? opts?.challenge ?? activeChallenge : null;
		const nextSetup = challenge ? {
			positions: {
				blue: { ...challenge.setup.positions.blue },
				red: { ...challenge.setup.positions.red }
			},
			wallsLeft: { ...challenge.setup.wallsLeft },
			walls: challenge.setup.walls.map((w) => ({ ...w })),
			turn: challenge.setup.turn ?? "blue"
		} : createDefaultInitialSetup();
		const initialState = challenge ? createGameStateFromSetup(challenge.setup) : createInitialGameState();
		const newId = makeMatchId();
		finalizedMatchRef.current = null;
		setGameMode(mode);
		setAiDifficulty(nextDiff);
		setActiveChallenge(challenge);
		setTournament(mode === "tournament_local" || mode === "tournament_ai" ? opts?.keepTournament ?? tournamentRef.current : tournamentRef.current && tournamentRef.current.champion === null ? tournamentRef.current : null);
		setCurrentMatchId(newId);
		setCurrentInitialSetup(nextSetup);
		setLastReward(null);
		setLastReplay(null);
		setSmartHint(null);
		setPendingWall(null);
		setGameState(initialState);
		setInputMode("move");
		setToastMessage(null);
		if (!cameraLockedRef.current) setCameraResetNonce((n) => n + 1);
		setScreen("playing");
		document.activeElement?.blur?.();
	}, [
		clearTimers,
		aiDifficulty,
		activeChallenge
	]);
	const startLocalTournament = import_react$1.useCallback((rounds) => {
		const t = createLocalTournament(rounds);
		setTournament(t);
		tournamentRef.current = t;
		startNewMatch("tournament_local", { keepTournament: t });
	}, [startNewMatch]);
	const startAITournament = import_react$1.useCallback((rounds) => {
		const t = createAITournament(rounds);
		setTournament(t);
		tournamentRef.current = t;
		const diff = getTournamentRoundDifficulty(t) ?? "easy";
		startNewMatch("tournament_ai", {
			diff,
			keepTournament: t
		});
	}, [startNewMatch]);
	const startNextTournamentRound = import_react$1.useCallback(() => {
		const t = tournamentRef.current;
		if (!t || t.champion !== null) return;
		const mode = t.type === "ai" ? "tournament_ai" : "tournament_local";
		const diff = t.type === "ai" ? getTournamentRoundDifficulty(t) : aiDifficulty;
		startNewMatch(mode, {
			diff,
			keepTournament: t
		});
	}, [aiDifficulty, startNewMatch]);
	const abandonTournament = import_react$1.useCallback(() => {
		clearTimers();
		soundEngine.playUiClick();
		clearSavedTournament();
		tournamentRef.current = null;
		setTournament(null);
	}, [clearTimers]);
	import_react$1.useEffect(() => {
		if (screen !== "playing" || !isAiControlledMode(gameMode) || gameState.turn !== "red" || gameState.winner !== null) return;
		setAiThinking(true);
		setSmartHint(null);
		const delayMs = aiDifficulty === "easy" ? 460 : aiDifficulty === "medium" ? 560 : aiDifficulty === "hard" ? 620 : 700;
		aiTimerRef.current = window.setTimeout(() => {
			const current = gameStateRef.current;
			if (current.winner !== null || current.turn !== "red") {
				setAiThinking(false);
				return;
			}
			let aiAction = null;
			try {
				aiAction = chooseSafeAIMove(current, aiDifficulty);
			} catch {
				aiAction = null;
			}
			if (!aiAction) {
				const legal = getLegalMoves(current, current.turn);
				if (legal.length > 0) {
					let best = legal[0];
					let bestDist = getShortestPathDistance(current.walls, best, current.turn);
					for (let i = 1; i < legal.length; i++) {
						const d = getShortestPathDistance(current.walls, legal[i], current.turn);
						if (d !== -1 && (bestDist === -1 || d < bestDist)) {
							best = legal[i];
							bestDist = d;
						}
					}
					aiAction = {
						type: "move",
						to: best
					};
				}
			}
			if (!aiAction) {
				setAiThinking(false);
				showToast("No legal moves available for AI.");
				return;
			}
			let res = applyAction(current, aiAction);
			if (!res.ok) {
				const legal = getLegalMoves(current, current.turn);
				for (let i = 0; i < legal.length; i++) {
					const attempt = applyAction(current, {
						type: "move",
						to: legal[i]
					});
					if (attempt.ok) {
						aiAction = {
							type: "move",
							to: legal[i]
						};
						res = attempt;
						break;
					}
				}
			}
			setAiThinking(false);
			if (res.ok) {
				setPendingWall(null);
				if (aiAction.type === "move") {
					const isJump = Math.abs(aiAction.to.row - current.positions.red.row) + Math.abs(aiAction.to.col - current.positions.red.col) === 2;
					soundEngine.playMove(isJump);
				} else soundEngine.playWallPlace();
				setGameState(res.nextState);
				if (res.nextState.winner !== null) finalizeCompletedMatch(res.nextState, gameMode, aiDifficulty, currentMatchId, currentInitialSetup, activeChallenge);
			} else showToast("AI could not complete its turn safely.");
		}, delayMs);
		return () => {
			if (aiTimerRef.current !== null) {
				window.clearTimeout(aiTimerRef.current);
				aiTimerRef.current = null;
			}
		};
	}, [
		screen,
		gameMode,
		gameState.turn,
		gameState.winner,
		gameState.turnCount,
		aiDifficulty,
		currentMatchId,
		currentInitialSetup,
		activeChallenge,
		finalizeCompletedMatch,
		showToast
	]);
	import_react$1.useEffect(() => {
		if (screen !== "replaying" || !replayPlaying || !activeReplay) return;
		const total = activeReplay.moves.length;
		if (replayStep >= total) {
			setReplayPlaying(false);
			return;
		}
		const intervalMs = replaySpeed === 2 ? 450 : 900;
		const id = window.setInterval(() => {
			setReplayStep((prev) => {
				if (prev + 1 >= total) {
					setReplayPlaying(false);
					return total;
				}
				return prev + 1;
			});
		}, intervalMs);
		return () => window.clearInterval(id);
	}, [
		screen,
		replayPlaying,
		activeReplay,
		replaySpeed,
		replayStep
	]);
	const handleCellClick = import_react$1.useCallback((coord) => {
		const current = gameStateRef.current;
		if (screen !== "playing" || aiThinking || current.winner !== null) return;
		if (isAiControlledMode(gameMode) && current.turn !== "blue") return;
		if (!isValidPawnMove(current, current.turn, coord)) return;
		const prevPos = current.positions[current.turn];
		const isJump = Math.abs(coord.row - prevPos.row) + Math.abs(coord.col - prevPos.col) === 2;
		const res = applyAction(current, {
			type: "move",
			to: coord
		});
		if (res.ok) {
			setSmartHint(null);
			setPendingWall(null);
			setInputMode("move");
			soundEngine.playMove(isJump);
			gameStateRef.current = res.nextState;
			setGameState(res.nextState);
			if (res.nextState.winner !== null) finalizeCompletedMatch(res.nextState, gameMode, aiDifficulty, currentMatchId, currentInitialSetup, activeChallenge);
		}
	}, [
		screen,
		aiThinking,
		gameMode,
		aiDifficulty,
		currentMatchId,
		currentInitialSetup,
		activeChallenge,
		finalizeCompletedMatch
	]);
	const handleWallPlace = import_react$1.useCallback((row, col, orientation) => {
		const current = gameStateRef.current;
		if (screen !== "playing" || aiThinking || current.winner !== null) return;
		if (isAiControlledMode(gameMode) && current.turn !== "blue") return;
		const res = applyAction(current, {
			type: "wall",
			wall: {
				row,
				col,
				orientation
			}
		});
		if (res.ok) {
			setSmartHint(null);
			setPendingWall(null);
			soundEngine.playWallPlace();
			gameStateRef.current = res.nextState;
			setGameState(res.nextState);
			setInputMode("move");
		} else {
			soundEngine.playInvalid();
			showToast(wallValidationMessage(res.reason));
		}
	}, [
		screen,
		aiThinking,
		gameMode,
		showToast
	]);
	const handleSetInputMode = import_react$1.useCallback((mode, expectedPlayer) => {
		const current = gameStateRef.current;
		if (screen !== "playing" || aiThinking || current.winner !== null) return;
		if (isAiControlledMode(gameMode) && current.turn !== "blue") return;
		if (expectedPlayer !== void 0 && expectedPlayer !== current.turn) return;
		if (mode !== "move" && current.wallsLeft[current.turn] <= 0) {
			soundEngine.playInvalid();
			showToast("No walls remaining.");
			return;
		}
		soundEngine.playUiClick();
		setInputMode(mode);
		if (mode === "move") setPendingWall(null);
		else {
			const nextOrientation = mode === "wallV" ? "V" : "H";
			setPendingWall((prev) => prev ? {
				...prev,
				orientation: nextOrientation
			} : null);
		}
	}, [
		screen,
		aiThinking,
		gameMode,
		showToast
	]);
	const handleRotateWall = import_react$1.useCallback((expectedPlayer) => {
		const current = gameStateRef.current;
		if (screen !== "playing" || aiThinking || current.winner !== null) return;
		if (isAiControlledMode(gameMode) && current.turn !== "blue") return;
		if (expectedPlayer !== void 0 && expectedPlayer !== current.turn) return;
		if (current.wallsLeft[current.turn] <= 0) return;
		soundEngine.playUiClick();
		const nextMode = inputMode === "wallV" ? "wallH" : "wallV";
		const nextOrientation = nextMode === "wallV" ? "V" : "H";
		setInputMode(nextMode);
		setPendingWall((prev) => prev ? {
			...prev,
			orientation: nextOrientation
		} : null);
	}, [
		screen,
		aiThinking,
		gameMode,
		inputMode
	]);
	const handleCancelWall = import_react$1.useCallback((expectedPlayer) => {
		const current = gameStateRef.current;
		if (screen !== "playing" || aiThinking || current.winner !== null) return;
		if (isAiControlledMode(gameMode) && current.turn !== "blue") return;
		if (expectedPlayer !== void 0 && expectedPlayer !== current.turn) return;
		soundEngine.playUiClick();
		setPendingWall(null);
		setInputMode("move");
	}, [
		screen,
		aiThinking,
		gameMode
	]);
	import_react$1.useEffect(() => {
		if ((inputMode === "wallH" || inputMode === "wallV") && gameState.wallsLeft[gameState.turn] <= 0) {
			setInputMode("move");
			setPendingWall(null);
		}
	}, [
		inputMode,
		gameState.wallsLeft,
		gameState.turn
	]);
	const handleInvalidWallAttempt = import_react$1.useCallback((reason) => {
		soundEngine.playInvalid();
		showToast(wallValidationMessage(reason));
	}, [showToast]);
	const handleUndo = import_react$1.useCallback(() => {
		const current = gameStateRef.current;
		if (aiThinking || screen !== "playing" || current.winner !== null || current.history.length === 0) return;
		soundEngine.playUiClick();
		setSmartHint(null);
		setPendingWall(null);
		const steps = isAiControlledMode(gameMode) && current.turn === "blue" && current.history.length >= 2 ? 2 : 1;
		setGameState((prev) => prev.winner !== null ? prev : undoLastTurn(prev, steps));
		setInputMode("move");
	}, [
		aiThinking,
		screen,
		gameMode
	]);
	const handleRequestHint = import_react$1.useCallback((expectedPlayer) => {
		const current = gameStateRef.current;
		if (screen !== "playing" || aiThinking || current.winner !== null) return;
		if (isAiControlledMode(gameMode) && current.turn !== "blue") return;
		if (expectedPlayer !== void 0 && expectedPlayer !== current.turn) return;
		soundEngine.playUiClick();
		if (smartHint) {
			setSmartHint(null);
			return;
		}
		if (!isAndroidNative()) {
			const computed = computeSmartHint(current);
			if (computed) setSmartHint(computed);
			else showToast("No hint available for this position.");
			return;
		}
		if (hintAdPendingRef.current) return;
		hintAdPendingRef.current = true;
		const requestedTurnCount = current.turnCount;
		adMobService.showRewardedAdForHint().then((result) => {
			if (!result.granted) {
				if (result.reason === "dismissed") showToast("Watch the full ad to unlock a hint.");
				else if (result.reason === "unavailable") showToast("Ad unavailable right now. Keep playing!");
				return;
			}
			const latest = gameStateRef.current;
			if (latest.winner !== null || latest.turnCount !== requestedTurnCount) return;
			const computed = computeSmartHint(latest);
			if (computed) setSmartHint(computed);
			else showToast("No hint available for this position.");
		}).finally(() => {
			hintAdPendingRef.current = false;
		});
	}, [
		screen,
		aiThinking,
		gameMode,
		smartHint,
		showToast
	]);
	const openReplay = import_react$1.useCallback((replay, returnTo = "replays") => {
		clearTimers();
		soundEngine.playUiClick();
		setReturnScreen(returnTo);
		setActiveReplay(replay);
		setReplayStep(0);
		setReplayPlaying(false);
		setSmartHint(null);
		if (!cameraLockedRef.current) setCameraResetNonce((n) => n + 1);
		setScreen("replaying");
	}, [clearTimers]);
	const handleZoomIn = import_react$1.useCallback(() => {
		if (cameraLockedRef.current) return;
		soundEngine.playUiClick();
		setCameraZoomCommand((prev) => ({
			nonce: (prev?.nonce ?? 0) + 1,
			direction: "in"
		}));
	}, []);
	const handleZoomOut = import_react$1.useCallback(() => {
		if (cameraLockedRef.current) return;
		soundEngine.playUiClick();
		setCameraZoomCommand((prev) => ({
			nonce: (prev?.nonce ?? 0) + 1,
			direction: "out"
		}));
	}, []);
	const handleToggleCameraLock = import_react$1.useCallback(() => {
		soundEngine.playUiClick();
		setCameraLocked((prev) => {
			const next = !prev;
			showToast(next ? "Camera locked — position & zoom fixed" : "Camera unlocked");
			return next;
		});
	}, [showToast]);
	const handleResetCamera = import_react$1.useCallback(() => {
		if (cameraLockedRef.current) return;
		soundEngine.playUiClick();
		setCameraResetNonce((n) => n + 1);
	}, []);
	import_react$1.useEffect(() => {
		const onKeyDown = (e) => {
			const el = e.target;
			const tag = el?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
			if (screen === "menu" && (e.key === "Enter" || e.key === " ")) {
				if (tag === "BUTTON" || tag === "A" || el?.getAttribute("role") === "button") return;
				e.preventDefault();
				startNewMatch("local");
				return;
			}
			if (screen === "playing") {
				if (e.key === "Escape" && (inputMode === "wallH" || inputMode === "wallV")) {
					e.preventDefault();
					handleCancelWall();
				} else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
					e.preventDefault();
					soundEngine.playUiClick();
					setScreen("paused");
				} else if (e.key === "m" || e.key === "M") setSettings((s) => ({
					...s,
					sfxEnabled: !s.sfxEnabled
				}));
				else if (e.key === "1") handleSetInputMode("move");
				else if (e.key === "2") handleSetInputMode("wallH");
				else if (e.key === "3") handleSetInputMode("wallV");
				else if ((e.key === "r" || e.key === "R") && (inputMode === "wallH" || inputMode === "wallV")) {
					e.preventDefault();
					handleRotateWall();
				} else if (e.key === "h" || e.key === "H") {
					e.preventDefault();
					handleRequestHint();
				} else if (e.key === "z" || e.key === "Z") handleUndo();
				else if (e.key === "l" || e.key === "L") {
					e.preventDefault();
					handleToggleCameraLock();
				} else if (e.key === "+" || e.key === "=") {
					e.preventDefault();
					handleZoomIn();
				} else if (e.key === "-" || e.key === "_") {
					e.preventDefault();
					handleZoomOut();
				}
			} else if (screen === "paused" && (e.key === "Escape" || e.key === "p" || e.key === "P")) {
				e.preventDefault();
				soundEngine.playUiClick();
				setScreen("playing");
			} else if (screen === "replaying") {
				if (e.key === "Escape") {
					e.preventDefault();
					setReplayPlaying(false);
					setScreen(returnScreen);
				} else if (e.key === " ") {
					e.preventDefault();
					setReplayPlaying((p) => !p);
				} else if (e.key === "ArrowRight" && activeReplay) {
					setReplayPlaying(false);
					setReplayStep((s) => Math.min(activeReplay.moves.length, s + 1));
				} else if (e.key === "ArrowLeft") {
					setReplayPlaying(false);
					setReplayStep((s) => Math.max(0, s - 1));
				} else if (e.key === "l" || e.key === "L") {
					e.preventDefault();
					handleToggleCameraLock();
				} else if (e.key === "+" || e.key === "=") {
					e.preventDefault();
					handleZoomIn();
				} else if (e.key === "-" || e.key === "_") {
					e.preventDefault();
					handleZoomOut();
				}
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		screen,
		inputMode,
		startNewMatch,
		handleUndo,
		handleRequestHint,
		handleSetInputMode,
		handleRotateWall,
		handleCancelWall,
		handleZoomIn,
		handleZoomOut,
		handleToggleCameraLock,
		returnScreen,
		activeReplay
	]);
	const replayGameState = import_react$1.useMemo(() => {
		if (screen !== "replaying" || !activeReplay) return null;
		return getReplayStateAtStep(activeReplay, replayStep);
	}, [
		screen,
		activeReplay,
		replayStep
	]);
	const displayedGameState = replayGameState ?? gameState;
	const isShowcaseMode = screen === "menu" || screen === "mode_select" || screen === "ai_difficulty" || screen === "profile" || screen === "daily_challenges" || screen === "tournament_setup" || screen === "replays";
	const boardInteractive = screen === "playing" && !aiThinking && (!isAiControlledMode(gameMode) || gameState.turn === "blue");
	const matchBadge = import_react$1.useMemo(() => {
		if (gameMode === "daily" && activeChallenge) return `Daily · ${activeChallenge.title}`;
		if ((gameMode === "tournament_local" || gameMode === "tournament_ai") && tournament) return `${tournament.type === "ai" ? "AI Gauntlet" : "Tournament"} · Round ${tournament.currentRound}/${tournament.totalRounds} (${tournament.scores.blue}–${tournament.scores.red})`;
		return null;
	}, [
		gameMode,
		activeChallenge,
		tournament
	]);
	const todayCompleted = profile.dailyCompleted[todayKey] ?? [];
	return /* @__PURE__ */ import_jsx_runtime.jsxs("main", {
		className: "relative w-full h-full overflow-hidden bg-[#14110f]",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(ErrorBoundary, {
				variant: "canvas",
				onRetry: () => setCameraResetNonce((n) => n + 1),
				children: /* @__PURE__ */ import_jsx_runtime.jsx(GameBoard3D, {
					gameState: displayedGameState,
					isShowcaseMode,
					interactive: boardInteractive,
					inputMode,
					theme: settings.theme,
					cameraPreset: settings.cameraPreset,
					showLegalMoves: settings.showLegalMoves,
					showPathHint: settings.showPathHint,
					smartHint: screen === "playing" ? smartHint : null,
					pendingWall: screen === "playing" ? pendingWall : null,
					cameraResetNonce,
					cameraLocked,
					cameraZoomCommand,
					onCellClick: handleCellClick,
					onWallPlace: handleWallPlace,
					onPreviewWall: setPendingWall,
					onInvalidWallAttempt: handleInvalidWallAttempt
				})
			}),
			screen === "playing" && /* @__PURE__ */ import_jsx_runtime.jsx(GameHud, {
				gameState,
				gameMode,
				aiDifficulty,
				aiThinking,
				inputMode,
				sfxEnabled: settings.sfxEnabled,
				toastMessage,
				smartHint,
				matchBadge,
				pendingWall,
				onSetInputMode: handleSetInputMode,
				onRotateWall: handleRotateWall,
				onCancelWall: handleCancelWall,
				onRequestHint: handleRequestHint,
				onDismissHint: () => setSmartHint(null),
				onUndo: handleUndo,
				cameraLocked,
				onZoomIn: handleZoomIn,
				onZoomOut: handleZoomOut,
				onToggleCameraLock: handleToggleCameraLock,
				onResetCamera: handleResetCamera,
				onPause: () => {
					soundEngine.playUiClick();
					setScreen("paused");
				},
				onToggleMute: () => setSettings((s) => ({
					...s,
					sfxEnabled: !s.sfxEnabled
				})),
				onRestart: () => startNewMatch(gameMode, {
					diff: aiDifficulty,
					challenge: activeChallenge
				})
			}),
			screen === "replaying" && activeReplay && replayGameState && /* @__PURE__ */ import_jsx_runtime.jsx(ReplayHud, {
				replay: activeReplay,
				step: replayStep,
				state: replayGameState,
				playing: replayPlaying,
				speed: replaySpeed,
				onTogglePlay: () => {
					soundEngine.playUiClick();
					if (!replayPlaying && replayStep >= activeReplay.moves.length) {
						setReplayStep(0);
						setReplayPlaying(true);
					} else setReplayPlaying((p) => !p);
				},
				onStepBack: () => {
					soundEngine.playUiClick();
					setReplayPlaying(false);
					setReplayStep((s) => Math.max(0, s - 1));
				},
				onStepForward: () => {
					soundEngine.playUiClick();
					setReplayPlaying(false);
					setReplayStep((s) => Math.min(activeReplay.moves.length, s + 1));
				},
				onRestart: () => {
					soundEngine.playUiClick();
					setReplayPlaying(false);
					setReplayStep(0);
				},
				onToggleSpeed: () => {
					soundEngine.playUiClick();
					setReplaySpeed((s) => s === 1 ? 2 : 1);
				},
				onExit: () => {
					soundEngine.playUiClick();
					setReplayPlaying(false);
					setScreen(returnScreen);
				},
				cameraLocked,
				onZoomIn: handleZoomIn,
				onZoomOut: handleZoomOut,
				onToggleCameraLock: handleToggleCameraLock,
				onResetCamera: handleResetCamera
			}),
			screen === "menu" && /* @__PURE__ */ import_jsx_runtime.jsx(MainMenu, {
				profile,
				onLocalPlay: () => startNewMatch("local"),
				onVsAI: () => {
					soundEngine.playUiClick();
					setScreen("ai_difficulty");
				},
				onDailyChallenges: () => {
					soundEngine.playUiClick();
					setScreen("daily_challenges");
				},
				onTournament: () => {
					soundEngine.playUiClick();
					setScreen("tournament_setup");
				},
				onReplays: () => {
					soundEngine.playUiClick();
					setScreen("replays");
				},
				onProfile: () => {
					soundEngine.playUiClick();
					setScreen("profile");
				},
				onHowToPlay: () => {
					soundEngine.playUiClick();
					setReturnScreen("menu");
					setScreen("how_to_play");
				},
				onSettings: () => {
					soundEngine.playUiClick();
					setReturnScreen("menu");
					setScreen("settings");
				}
			}),
			screen === "mode_select" && /* @__PURE__ */ import_jsx_runtime.jsx(ModeSelectionScreen, {
				onSelectLocal: () => startNewMatch("local"),
				onSelectAI: () => {
					soundEngine.playUiClick();
					setScreen("ai_difficulty");
				},
				onBack: () => {
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "ai_difficulty" && /* @__PURE__ */ import_jsx_runtime.jsx(AIDifficultyScreen, {
				selected: aiDifficulty,
				onSelect: (d) => {
					soundEngine.playUiClick();
					setAiDifficulty(d);
				},
				onStart: () => startNewMatch("ai", { diff: aiDifficulty }),
				onBack: () => {
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "profile" && /* @__PURE__ */ import_jsx_runtime.jsx(ProfileScreen, {
				profile,
				onUpdateProfile: (patch) => setProfile((prev) => ({
					...prev,
					...patch,
					...patch.name !== void 0 ? { name: sanitizePlayerName(patch.name, prev.name || "Challenger") } : {}
				})),
				onBack: () => {
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "daily_challenges" && /* @__PURE__ */ import_jsx_runtime.jsx(DailyChallengesScreen, {
				challenges: dailyChallenges,
				completedIds: todayCompleted,
				onStartChallenge: (ch) => startNewMatch("daily", {
					diff: ch.difficulty,
					challenge: ch
				}),
				onBack: () => {
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "tournament_setup" && /* @__PURE__ */ import_jsx_runtime.jsx(TournamentSetupScreen, {
				activeTournament: tournament,
				onResumeTournament: startNextTournamentRound,
				onAbandonTournament: abandonTournament,
				onStartLocal: startLocalTournament,
				onStartAI: startAITournament,
				onBack: () => {
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "tournament_result" && tournament && /* @__PURE__ */ import_jsx_runtime.jsx(TournamentResultScreen, {
				tournament,
				lastReward,
				onNextRound: startNextTournamentRound,
				onNewTournament: () => {
					clearTimers();
					soundEngine.playUiClick();
					clearSavedTournament();
					tournamentRef.current = null;
					setTournament(null);
					setScreen("tournament_setup");
				},
				onMainMenu: () => {
					clearTimers();
					soundEngine.playUiClick();
					if (tournament.champion !== null) {
						clearSavedTournament();
						tournamentRef.current = null;
						setTournament(null);
					}
					setScreen("menu");
				}
			}),
			screen === "replays" && /* @__PURE__ */ import_jsx_runtime.jsx(ReplaysScreen, {
				replays,
				onPlayReplay: (rp) => openReplay(rp, "replays"),
				onDeleteReplay: (id) => {
					soundEngine.playUiClick();
					setReplays((prev) => prev.filter((r) => r.id !== id));
				},
				onBack: () => {
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "how_to_play" && /* @__PURE__ */ import_jsx_runtime.jsx(HowToPlayScreen, { onClose: () => {
				soundEngine.playUiClick();
				setScreen(returnScreen);
			} }),
			screen === "settings" && /* @__PURE__ */ import_jsx_runtime.jsx(SettingsScreen, {
				settings,
				onChange: setSettings,
				playerName: profile.name,
				activeLegalDoc,
				onChangeLegalDoc: setActiveLegalDoc,
				onClose: () => {
					soundEngine.playUiClick();
					setActiveLegalDoc(null);
					setScreen(returnScreen);
				}
			}),
			screen === "paused" && /* @__PURE__ */ import_jsx_runtime.jsx(PauseMenu, {
				onResume: () => {
					soundEngine.playUiClick();
					setScreen("playing");
				},
				onRestart: () => startNewMatch(gameMode, {
					diff: aiDifficulty,
					challenge: activeChallenge
				}),
				onHowToPlay: () => {
					soundEngine.playUiClick();
					setReturnScreen("paused");
					setScreen("how_to_play");
				},
				onSettings: () => {
					soundEngine.playUiClick();
					setReturnScreen("paused");
					setScreen("settings");
				},
				onMainMenu: () => {
					clearTimers();
					soundEngine.playUiClick();
					setScreen("menu");
				}
			}),
			screen === "winner" && /* @__PURE__ */ import_jsx_runtime.jsx(WinnerScreen, {
				gameState,
				gameMode,
				aiDifficulty,
				reward: lastReward,
				onWatchReplay: lastReplay ? () => openReplay(lastReplay, "winner") : void 0,
				onPlayAgain: () => startNewMatch(gameMode, {
					diff: aiDifficulty,
					challenge: activeChallenge
				}),
				onChangeMode: () => {
					soundEngine.playUiClick();
					setScreen("mode_select");
				},
				onMainMenu: () => {
					clearTimers();
					soundEngine.playUiClick();
					setScreen("menu");
				}
			})
		]
	});
}
// src/main.tsx
import_client.createRoot(document.getElementById("root")).render(/* @__PURE__ */ import_jsx_runtime.jsx(ErrorBoundary, {
	variant: "app",
	children: /* @__PURE__ */ import_jsx_runtime.jsx(App, {})
}));
export { WebPlugin as n, AdmobConsentStatus as t };
