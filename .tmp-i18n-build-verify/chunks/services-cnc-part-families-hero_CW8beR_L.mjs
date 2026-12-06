const servicesHero = new Proxy({"src":"/_astro/services-cnc-part-families-hero.CzarumMD.webp","width":1672,"height":941,"format":"webp"}, {
						get(target, name, receiver) {
							if (name === 'clone') {
								return structuredClone(target);
							}
							if (name === 'fsPath') {
								return "C:/Users/samla/Documents/belaroprecision/src/assets/images/pages/services/services-cnc-part-families-hero.webp";
							}
							if (target[name] !== undefined && globalThis.astroAsset) globalThis.astroAsset?.referencedImages.add("C:/Users/samla/Documents/belaroprecision/src/assets/images/pages/services/services-cnc-part-families-hero.webp");
							return target[name];
						}
					});

export { servicesHero as s };
