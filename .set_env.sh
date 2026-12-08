export ENV_NAME=Python
export ENV_HOME=$PWD
export ENV_REPO=${ENV_REPO:-<MISSING>}
export ENV_VSCODE=ui-layout-studio

. venv env    init
. venv vscode init

. venv python     init 3.14
