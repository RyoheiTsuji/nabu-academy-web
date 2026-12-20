export const pages = {
  "home": {
    "path": "/",
    "h1": "間違えたって\nいいんだよ。",
    "title": "NabuAcademy｜中学生・高校生の英語の家庭学習",
    "description": "間違えたっていいんだよ。英文法・長文読解・英作文・リスニングの学び方と、昨日の一問を見直す復習ノート「MyNote」を紹介します。",
    "anchors": {}
  },
  "about": {
    "path": "/about/",
    "h1": "NabuAcademyとは",
    "title": "NabuAcademyとは｜NabuAcademy",
    "description": "一人の生徒の英作文から始まったNabuAcademy。開発のきっかけ、大切にしていること、運営者Ray★Gunについて紹介します。",
    "anchors": {
      "schools": "教育機関の方へ",
      "operator": "運営者情報"
    }
  },
  "features": {
    "path": "/features/",
    "h1": "学習機能",
    "title": "英語の学習機能と復習ノート｜NabuAcademy",
    "description": "語順を考える一問から、英文を読む・書く・聞く練習まで。自分の答えを見直す方法を例文とともに紹介します。",
    "anchors": {
      "grammar": "英文法 ｜ 語順を考えてみよう",
      "reading": "長文読解 ｜ その答え、どこに書いてある？",
      "writing": "英作文 ｜ 書いた文と添削を見比べる",
      "listening": "リスニング ｜ 知っている言葉が、どう聞こえた？",
      "mynote": "MyNote ｜ 昨日の一問を、今日の練習に"
    }
  },
  "families": {
    "path": "/families/",
    "h1": "生徒・保護者の方へ",
    "title": "生徒・保護者の方へ｜NabuAcademy",
    "description": "家庭での30分の使い方、個別にご案内している英語の家庭学習モニターの条件、よくあるご質問をまとめました。",
    "anchors": {
      "routine": "ある日の30分",
      "monitor": "家庭学習モニターのご案内",
      "faq": "よくあるご質問"
    }
  },
  "news": {
    "path": "/news/",
    "h1": "お知らせ",
    "title": "お知らせ｜NabuAcademy",
    "description": "サービスの更新情報や、ご利用に関するお知らせを掲載します。",
    "anchors": {}
  },
  "contact": {
    "path": "/contact/",
    "h1": "お問い合わせ",
    "title": "お問い合わせ｜NabuAcademy",
    "description": "NabuAcademyの使い方や不具合、家庭学習モニター、学習記録に関するご相談、教育機関からのお問い合わせをメールで受け付けています。",
    "anchors": {
      "schools": "教育機関の方へ"
    }
  },
  "privacy": {
    "path": "/privacy/",
    "h1": "プライバシーポリシー",
    "title": "プライバシーポリシー｜NabuAcademy",
    "description": "公式サイト、お問い合わせ、学習アプリで扱う情報と利用目的、相談方法について説明します。",
    "anchors": {
      "external-services": "5　外部サービスで処理する情報"
    }
  },
  "terms": {
    "path": "/terms/",
    "h1": "利用規約",
    "title": "利用規約｜NabuAcademy",
    "description": "NabuAcademyの利用条件、アカウントの管理、家庭学習モニターの休止や終了について説明します。",
    "anchors": {}
  },
  "404": {
    "path": "/404.html",
    "h1": "ページが見つかりませんでした",
    "title": "ページが見つかりませんでした｜NabuAcademy",
    "description": "トップページと学習アプリへのリンクをご案内します。",
    "anchors": {}
  }
} as const

export type Page = keyof typeof pages
