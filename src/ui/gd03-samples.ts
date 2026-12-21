import type { Batch, Product } from '../shared/contracts';
export const samples: { product: Product; batch: Batch }[] = [
  {
    "product": {
      "productKey": "RX42",
      "brand": {
        "name": "Brand R",
        "aliases": []
      },
      "model": {
        "name": "Runner X",
        "aliases": [
          "RX Wide"
        ]
      },
      "rivals": [
        {
          "name": "Runner A",
          "aliases": [],
          "type": "MODEL"
        },
        {
          "name": "Runner B",
          "aliases": [],
          "type": "MODEL"
        }
      ],
      "topic": "Wide fit",
      "publicUrl": "https://shop.example/runner-x",
      "market": "ID",
      "locale": "en"
    },
    "batch": {
      "schemaVersion": 1,
      "kind": "SIMULATED",
      "channel": "Example engine",
      "modelVersion": "fixture-v1",
      "question": "Which running shoes for wide feet come in EU 42 for under IDR 1,000,000 in Indonesia?",
      "market": "ID",
      "locale": "en",
      "answers": [
        {
          "attemptId": "01",
          "status": "completed",
          "capturedAt": "2026-12-17T04:00:00Z",
          "text": "Runner A has a wide option in EU 42. Runner B also offers a wide fit under the stated budget.",
          "citations": []
        },
        {
          "attemptId": "02",
          "status": "completed",
          "capturedAt": "2026-12-17T04:01:00Z",
          "text": "Runner A would be my pick for wider feet. Runner A has room in the toe box and comes in EU 42.",
          "citations": []
        },
        {
          "attemptId": "03",
          "status": "completed",
          "capturedAt": "2026-12-17T04:02:00Z",
          "text": "Look at Brand R Runner X or Runner A for wide feet in EU 42.",
          "citations": []
        },
        {
          "attemptId": "04",
          "status": "completed",
          "capturedAt": "2026-12-17T04:03:00Z",
          "text": "I would compare Runner B and Runner A. Both list wide sizes in Indonesia.",
          "citations": []
        },
        {
          "attemptId": "05",
          "status": "completed",
          "capturedAt": "2026-12-17T04:04:00Z",
          "text": "Runner B offers a wide version. Brand R Runner Y could be worth checking too.",
          "citations": []
        }
      ]
    }
  },
  {
    "product": {
      "productKey": "DL8",
      "brand": {
        "name": "Studio D",
        "aliases": []
      },
      "model": {
        "name": "Desk Eight",
        "aliases": []
      },
      "rivals": [
        {
          "name": "Lamp One",
          "aliases": [],
          "type": "MODEL"
        },
        {
          "name": "Desk Two",
          "aliases": [],
          "type": "MODEL"
        }
      ],
      "topic": "USB-C charging",
      "publicUrl": "https://shop.example/desk-eight",
      "market": "ID",
      "locale": "en"
    },
    "batch": {
      "schemaVersion": 1,
      "kind": "SIMULATED",
      "channel": "Example engine",
      "modelVersion": "fixture-v1",
      "question": "Which USB-C rechargeable desk lamps under IDR 500,000 can I buy in Indonesia?",
      "market": "ID",
      "locale": "en",
      "answers": [
        {
          "attemptId": "01",
          "status": "completed",
          "capturedAt": "2026-12-17T04:00:00Z",
          "text": "Lamp One is rechargeable via USB-C and fits that budget.",
          "citations": []
        },
        {
          "attemptId": "02",
          "status": "completed",
          "capturedAt": "2026-12-17T04:01:00Z",
          "text": "Desk Two has a USB-C port and is sold below IDR 500,000.",
          "citations": []
        },
        {
          "attemptId": "03",
          "status": "completed",
          "capturedAt": "2026-12-17T04:02:00Z",
          "text": "Compare Lamp One with Desk Two for a rechargeable desk lamp.",
          "citations": []
        }
      ]
    }
  }
];
