# Forge UI: Stable Diffusion WebUI Forge с Flux

_Владимир Ижмуков · автор системы роста Instagram через короткие ролики_

Forge UI, или Stable Diffusion WebUI Forge, это локальный интерфейс на базе AUTOMATIC1111 с поддержкой Flux. В Windows оригинальный Forge ставится из архива webui_forge_cu121_torch231.7z, а его форк Neo из ветки neo через git и uv. В Forge Neo 2.34 от 11 декабря 2026 года переписана система пресетов и обновлён PyTorch, а в основной ветке оригинального Forge последний коммит датирован 26 июня 2025 года.

## Что такое Forge

Stable Diffusion WebUI Forge это платформа поверх Stable Diffusion WebUI от разработчика lllyasviel. Название взято по аналогии с Minecraft Forge. Forge построен на коде AUTOMATIC1111 версии 1.10.1, поэтому интерфейс похож.

Forge Neo это форк от разработчика Haoming02. Он продолжает последнюю версию Forge и добавляет свежие модели, между пятью последними релизами проходило от 6 до 20 дней.

### Forge или Forge Neo

| Что сравниваем | Forge | Forge Neo |
|---|---|---|
| Обновления | основная ветка без коммитов с 26.06.2025 | релиз 2.34 от 11.12.2026. |
| Flux | NF4 и GGUF | Flux Kontext и Flux.2-Klein 4B и 9B, но не Flux.2-Dev. |
| Новые модели | Flux | Qwen-Image и Qwen-Image 2.1, Z-Image, Chroma, Lumina, Moss-Image, Krea 2, Anima. |
| Видео | встроенной поддержки в README нет | Wan 2.2 14B. |
| Поддержка bitsandbytes | есть | удалена. |
| Установка | архив для Windows | рекомендуемый способ для Windows: git clone и uv, окружение Python 3.13. |

Перечисленные выше новые модели заявлены только в Neo. У репозитория Forge Neo на 12 декабря 2026 года около 2 тысяч звёзд на GitHub, у оригинального Forge около 13 тысяч.

## Что нового в Forge Neo с октября по декабрь 2026

В Forge Neo 2.34 от 11 декабря 2026 года переписана система пресетов и обновлён PyTorch. По списку релизов на GitHub последние версии Forge Neo выходили так.

| Версия и дата | Что в описании |
|---|---|
| 2.34, 11 декабря | переписана система пресетов, обновлён PyTorch, автор настоятельно рекомендует чистую переустановку |
| 2.33.1, 5 декабря | мелкие улучшения удобства |
| 2.33, 21 ноября | доработан конструктор JSON-запросов (JSON Builder) для Moss-Image, мелкие улучшения |
| 2.32, 10 ноября | поддержка редактирования картинок Moss-Image-Edit |
| 2.31, 21 октября | поддержка модели Moss-Image |

Что за новая система пресетов, README объясняет так: теперь для каждого пресета сохраняются выбранные чекпоинт, дополнительные модули и параметры, на одну архитектуру можно сделать несколько пресетов, например Turbo и Base. Менять пресеты можно в разделе Settings, Preset Editor. Параметры, которыми управляет пресет, перекрывают значения из UI Defaults.

## Что умеет Forge

- **Flux.** Оригинальный Forge запускает Flux в форматах NF4 и GGUF, есть ползунок GPU Weight и [LoRA](/guides/lora-neyroset/) для Flux.
- **Цель проекта.** По README это ускорение и оптимизация памяти, замеров против AUTOMATIC1111 я не делал.
- **Пресеты в Neo.** Сохраняют выбранные модель и управляемые пресетом параметры.
- **Ускорители в Neo.** SageAttention, FlashAttention, Radial Attention для Wan 2.2, для Radial Attention нужно вручную поставить SpargeAttn. По умолчанию Neo сам выбирает первую доступную функцию внимания в порядке SageAttention, FlashAttention, xformers, PyTorch, базовая. По словам разработчика, встроенная функция PyTorch сейчас обычно не медленнее и стабильнее, поэтому ставить все подряд не нужно.
- **Редактирование картинок в Neo.** Модели с функцией правки по команде: Qwen-Image-Edit, Flux Kontext и другие. Для Moss-Image-Edit, Krea 2 Identity Edit и Anima Edit нужны отдельные LoRA, их ссылки даны в README.

## Как скачать и установить Forge

Ниже два способа установки в Windows: оригинальный Forge из архива и Forge Neo через git и uv.

### Оригинальный Forge архивом для Windows

1. Открой [репозиторий Forge на GitHub](https://github.com/lllyasviel/stable-diffusion-webui-forge).
2. Скачай архив webui_forge_cu121_torch231.7z, это рекомендованная сборка с CUDA 12.1.
3. Распакуй его.
4. Запусти update.bat, затем run.bat.

Есть сборка с CUDA 12.4 и PyTorch 2.4. Авторы пишут, что она быстрее, но с ней может сломаться MSVC и не работать xformers.

### Forge Neo в Windows

1. Поставь [git](https://git-scm.com/downloads) и склонируй ветку neo командой `git clone https://github.com/Haoming02/sd-webui-forge-classic sd-webui-forge-neo --branch neo`. Neo лежит в ветке neo репозитория [sd-webui-forge-classic](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo).
2. Поставь менеджер uv и в папке sd-webui-forge-neo создай окружение командой `uv venv venv --python 3.13 --seed`. Это рекомендуемый способ из README.
3. Добавь флаг `--uv` в строку `COMMANDLINE_ARGS` файла webui-user.bat.
4. Запусти webui-user.bat. При первом запуске Forge Neo сам установит нужные пакеты и откроет интерфейс в браузере.

Старым видеокартам, которые не поддерживают свежий PyTorch, придётся ставить более старую версию PyTorch вручную, как описано в вики проекта. Для версии 2.34 автор рекомендует чистую установку с нуля.

### Флаги запуска Forge Neo

Флаги пишут в файл webui-user.bat после `set COMMANDLINE_ARGS=` через пробел. Самые полезные из списка README:

| Флаг | Что делает |
|---|---|
| `--uv` | ставит пакеты через uv, установка идёт заметно быстрее |
| `--uv-symlink` | то же, но размер каталога установки по README падает примерно с 7 ГБ до 100 МБ, пакеты при этом остаются в кэше uv, и чистить его нельзя |
| `--model-ref` | указывает общую папку models, которая заменяет локальную, например с подпапками Stable-diffusion, Lora, VAE, ESRGAN |
| `--forge-ref-a1111-home` | берёт папки моделей из установки AUTOMATIC1111 |
| `--forge-ref-comfy-home` | берёт папки моделей из установки ComfyUI |
| `--sage`, `--flash`, `--xformers` | устанавливают соответствующий пакет ускорения, по документации Neo xformers не поддерживает видеокарты RTX 50 |
| `--api` | включает доступ к API |
| `--port` | порт сервера, по умолчанию 7860 |

Ссылки на файлы моделей собраны на вики-странице Download Models, а примеры настроек для части моделей на странице Inference References: [Download Models](https://github.com/Haoming02/sd-webui-forge-classic/wiki/Download-Models) и [Inference References](https://github.com/Haoming02/sd-webui-forge-classic/wiki/Inference-References). Туда стоит заглянуть и тем, кто ищет файлы для Flux.2-Klein: поддерживаются версии 4B и 9B.

## Частые ошибки в Forge

- **Flux тормозит в оригинальном Forge.** Попробуй снизить GPU Weight.
- **Холст не двигается.** В холсте Forge на Gradio 4 холст двигается правой кнопкой мыши.
- **Модель Qwen Edit или Kontext не определяется.** В Neo учитывается весь путь к файлу, включая имя файла и папки: в нём должны быть слова qwen и edit, а для Flux Kontext слово kontext.
- **Пропала функция в Neo.** SD2, SD3, Forge Spaces, Hypernetworks, обучение Textual Inversion и поддержка bitsandbytes там удалены, вопросы про них автор не принимает.
- **Нужна помощь с AMD или Stability Matrix.** По README автор Neo игнорирует обращения про видеокарты AMD и про проблемы, вызванные Stability Matrix. Для проверки воспроизведи ошибку на чистой установке по официальной инструкции, для AMD в README есть отдельная ссылка на руководство сообщества.
- **Видео не сохраняется.** Для экспорта видео из Wan 2.2 в системе должен стоять FFmpeg.

## Forge на русском

Интерфейс Forge и Forge Neo по умолчанию на английском. Работу русских пакетов перевода с ними я не проверял.

## Работает ли Forge в России

Уже установленный Forge с локальными файлами моделей генерирует на твоём компьютере. Для Neo git скачивает код, первый запуск устанавливает зависимости, а файлы моделей скачиваются отдельно. Доступность этих источников с российского адреса я не проверял.

## Минусы Forge

- В основной ветке оригинального Forge последний коммит датирован 26 июня 2025 года.
- Автор Neo прямо пишет, что обращения по удалённым функциям, по видеокартам AMD и по сторонним расширениям он игнорирует.
- В Neo удалили часть функций, включая SD3 и поддержку bitsandbytes, которую оригинальный Forge использует для формата NF4.
- Интерфейс по умолчанию на английском.

## Чем заменить Forge

Если хочется собирать генерацию из узлов, смотри ComfyUI.

| Программа | Чем отличается |
|---|---|
| [AUTOMATIC1111](/guides/automatic1111/) | оригинальный интерфейс, на котором построен Forge. |
| [ComfyUI](/guides/comfyui/) | узловой интерфейс. |
| [Fooocus](/guides/fooocus/) | программа с фокусом на SDXL, интегрировать более новые архитектуры автор пока не планирует. |
| SwarmUI | интерфейс, который использует ComfyUI как бэкенд. |

Общая картина по моделям и способам запуска собрана в [обзоре Stable Diffusion](/guides/stable-diffusion/), а про модели Flux есть отдельный [обзор Flux](/guides/flux-neyroset/).

## Частые вопросы

**Forge UI что это?**
Stable Diffusion WebUI Forge это интерфейс на базе AUTOMATIC1111 от разработчика lllyasviel с поддержкой Flux.

**Как скачать Forge UI?**
Оригинал одним архивом из релизов на GitHub, Forge Neo через git clone ветки neo.

**Forge Neo что это?**
Форк Forge с Qwen-Image, Flux.2-Klein, Z-Image и Wan 2.2, между пятью последними релизами от 6 до 20 дней.

**Forge или AUTOMATIC1111?**
Forge построен на коде AUTOMATIC1111, интерфейс похож, а целью проекта авторы называют ускорение и оптимизацию памяти, плюс поддержку Flux.

**Работает ли Flux в Forge?**
Да. В оригинале форматы NF4 и GGUF, в Neo Flux Kontext и Flux.2-Klein, поддержка bitsandbytes для NF4 там удалена.

**webui_forge_cu121_torch231.7z где скачать?**
У оригинального Forge это архив из раздела релизов на GitHub, ссылка есть в README репозитория lllyasviel. README Forge Neo предлагает ставить его через git clone.

**Как запустить Flux.2 в Forge Neo?**
Поддерживаются Flux.2-Klein 4B и 9B, Flux.2-Dev не поддерживается. Нужные файлы и параметры перечислены на страницах Download Models и Inference References в вики Forge Neo.

**Что нового в Forge Neo 2.34?**
Переписана система пресетов и обновлён PyTorch, автор рекомендует чистую переустановку.

## Что делать дальше

Выбери поддерживаемую модель и открой пример её настроек на странице Inference References в вики Neo. Для блога это значит одно: картинки и ролики можно делать у себя на компьютере без подписки на сам интерфейс. Остаётся главное, придумать, что показать и что сказать.

Как я пишу сценарии роликов через ChatGPT, разобрал здесь: [как вести Reels с ChatGPT и получать заявки](https://vladimir-izhmukov.ru/reels-chatgpt/?utm_source=baza&utm_medium=article&utm_campaign=forge-ui). Внутри готовые запросы для хуков.

Функции и установка сверены по [репозиторию Forge](https://github.com/lllyasviel/stable-diffusion-webui-forge), [репозиторию Forge Neo](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo), [списку релизов Neo](https://github.com/Haoming02/sd-webui-forge-classic/releases) и [вики Neo](https://github.com/Haoming02/sd-webui-forge-classic/wiki). Проверено 12 декабря 2026 года по README обоих репозиториев, списку релизов Neo и истории коммитов оригинального Forge, сами программы на этой дате я не запускал.
