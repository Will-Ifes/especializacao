# Engineering Academy para Android

O APK abre a mesma edição offline da Academy em um WebView. Suporta Android 8 ou posterior, com WebView atualizado. As fontes abertas a partir da aula usam o navegador do aparelho. A aplicação não solicita acesso à Internet nem ao armazenamento geral. Use **Dados** para exportar ou importar um backup JSON pelo seletor de documentos do Android. O navegador ou HTML antigo e o APK têm armazenamentos separados.

## Gerar

Instale o Android SDK Platform 35, Build Tools 35.0.0, Java e Python. Gere antes o HTML com npm. Configure um keystore próprio e conserve a chave para poder instalar atualizações do mesmo pacote.

```bash
npm ci
npm run build
export ANDROID_HOME=/caminho/para/android-sdk
export ACADEMY_ANDROID_KEYSTORE=/caminho/para/academy.p12
read -rsp 'Senha: ' ACADEMY_ANDROID_SIGN_PASSWORD
export ACADEMY_ANDROID_SIGN_PASSWORD
android/build-apk.sh dist/Software_Engineering_Academy_V24.html dist/Software_Engineering_Academy_V24.apk
```

A ponte de exportação usa um canal de mensagens direcionado à página principal do aplicativo. O APK grava a saída no documento escolhido pelo usuário. O aplicativo aceita JSON e Markdown para exportação.
