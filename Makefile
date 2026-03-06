PACKAGE_NAME := agent-ts

.PHONY: build clean install-global uninstall-global

build:
	npm run build
	chmod +x dist/main.js

clean:
	npm run clean

install-global: clean build
	npm install -g .

uninstall-global:
	npm uninstall -g $(PACKAGE_NAME)
