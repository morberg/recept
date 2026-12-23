LUA_FLAGS = --lua-filter=tools/xfrac.lua \
	--lua-filter=tools/columns.lua \
	--toc --toc-depth=2

LATEX_FLAGS = --template=tools/recipe-template.tex \
	--include-before-body=tools/format.tex \
	--pdf-engine=xelatex

all: jekyll pdf

jekyll: source/*/*.md source/* index.md tools/create-index.py web/_layouts/recipe.html web/assets/keep-awake.js
	uv run tools/create-index.py create-docs
	cp source/_config.yml docs/
	cp source/*.png docs/
	cp source/favicon.ico docs/
	cp -R web/_layouts docs/
	cp -R web/assets docs/

pdf: pdf/receptsamling.pdf

pdf/receptsamling.pdf: pdf/receptsamling.md tools/*
	pandoc pdf/receptsamling.md \
	$(LUA_FLAGS) \
	$(LATEX_FLAGS) \
	-o pdf/receptsamling.pdf

tex: pdf/receptsamling.tex 

pdf/receptsamling.tex: pdf/receptsamling.md tools/format.tex
	pandoc pdf/receptsamling.md \
	$(LUA_FLAGS) \
	$(LATEX_FLAGS) \
	-o pdf/receptsamling.tex

index.md: source/*/*.md tools/create-index.py
	mkdir -p docs
	uv run tools/create-index.py print-index > docs/index.md

pdf/receptsamling.md: source/*/*.md tools/create-index.py
	uv run tools/create-index.py single-markdown > pdf/receptsamling.md


.PHONY: parse
parse:
	@target='parse'; \
	args=''; \
	for arg in $(MAKECMDGOALS); do \
		if [ "$$arg" != "$$target" ]; then \
			args="$$args $$arg"; \
		fi; \
	done; \
	if [ -z "$$args" ]; then \
		echo "Error: URL not provided"; \
		echo ""; \
		echo "Usage: make parse <recipe-url>"; \
		echo ""; \
		echo "Example:"; \
		echo "  make parse https://www.koket.se/okonomiyaki-japanska-kalpannkakor"; \
		exit 1; \
	fi; \
	uv run tools/import-recipe.py $$args

.PHONY: clean
clean:
	rm -f pdf/*
	rm -rf docs

# Catch-all rule to handle URLs passed as targets
%:
	@: