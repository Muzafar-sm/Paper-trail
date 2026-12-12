# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: acceptance.spec.ts >> 9: revoke Bob while editor open
- Location: e2e\acceptance.spec.ts:133:1

# Error details

```
Test timeout of 120000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - banner [ref=f1e4]:
    - generic [ref=f1e5]:
      - link "Papertrail" [ref=f1e6] [cursor=pointer]:
        - /url: /
      - generic [ref=f1e7]:
        - generic [ref=f1e8]:
          - paragraph [ref=f1e9]: Alice Writer
          - paragraph [ref=f1e10]: alice@papertrail.demo · demo
        - button "Sign out" [ref=f1e11]
  - main [ref=f1e12]:
    - generic [ref=f1e13]:
      - generic [ref=f1e14]:
        - generic [ref=f1e15]:
          - link "← Documents" [ref=f1e16] [cursor=pointer]:
            - /url: /
          - generic [ref=f1e17]:
            - generic [ref=f1e18]: owner
            - generic [ref=f1e19]: Connected
            - link "Share" [ref=f1e20] [cursor=pointer]:
              - /url: "#share-panel"
            - button "Delete" [ref=f1e21]
        - generic [ref=f1e22]:
          - heading "Edited by Bob API" [level=1] [ref=f1e23]
          - button "Rename" [ref=f1e25]
        - generic [ref=f1e27]:
          - generic [ref=f1e29]:
            - generic [ref=f1e30]: Connected
            - generic [ref=f1e31]: CRDT sync
            - generic [ref=f1e32]:
              - generic [ref=f1e33]: 1 online
              - generic "Alice Writer" [ref=f1e35]: A
          - generic [ref=f1e36]:
            - button "Bold" [ref=f1e37]:
              - generic [ref=f1e38]: B
            - button "Italic" [ref=f1e39]:
              - generic [ref=f1e40]: I
            - button "Underline" [ref=f1e41]:
              - generic [ref=f1e42]: U
            - button "H1" [ref=f1e44]
            - button "H2" [ref=f1e45]
            - button "H3" [ref=f1e46]
            - button "Bulleted List" [ref=f1e48]
            - button "Numbered List" [ref=f1e49]
          - textbox [ref=f1e51]:
            - heading "HEAD-A-1797052792782" [level=2] [ref=f1e52]
            - heading "HEAD-A-1797052568730" [level=2] [ref=f1e53]
            - heading "HEAD-A-1797052215205" [level=2] [ref=f1e54]
            - heading "HEAD-A-1797052007951" [level=2] [ref=f1e55]
            - heading "HEAD-A-1797051922026" [level=2] [ref=f1e56]
            - heading "HEAD-A-1797051731586" [level=2] [ref=f1e57]
            - heading "HEAD-A-1797051677405" [level=2] [ref=f1e58]
            - heading "HEAD-A-1797051643884" [level=1] [ref=f1e59]
            - heading "Welcome to Papertrail" [level=1] [ref=f1e60]
            - paragraph [ref=f1e61]: This demo document is owned by Alice. Bob has edit access; Carol has view access.
            - paragraph [ref=f1e62]: Switch accounts from the top bar to see how sharing works.
            - paragraph [ref=f1e63]: Alice-ACCEPT-1797051643884
            - paragraph [ref=f1e64]: Bob-ACCEPT-1797051643884
            - paragraph [ref=f1e65]: TAIL-B-1797051643884
            - paragraph [ref=f1e66]: Alice-ACCEPT-1797051677405
            - paragraph [ref=f1e67]: Bob-ACCEPT-1797051677405
            - paragraph [ref=f1e68]: TAIL-B-1797051677405
            - paragraph [ref=f1e69]: PERSIST-FMT-1797051684148
            - paragraph [ref=f1e70]: Alice-ACCEPT-1797051731586
            - paragraph [ref=f1e71]: Bob-ACCEPT-1797051731586
            - paragraph [ref=f1e72]: TAIL-B-1797051731586
            - heading "PERSIST-FMT-1797051739942" [level=2] [ref=f1e73]
            - paragraph [ref=f1e74]
            - paragraph [ref=f1e75]: OFFLINE-ALICE-1797051749576
            - paragraph [ref=f1e76]: Alice-ACCEPT-1797051922026
            - paragraph [ref=f1e77]: Bob-ACCEPT-1797051922026
            - paragraph [ref=f1e78]: TAIL-B-1797051922026
            - heading "PERSIST-FMT-1797051928833" [level=2] [ref=f1e79]
            - paragraph [ref=f1e80]
            - paragraph [ref=f1e81]: OFFLINE-ALICE-1797051938789
            - paragraph [ref=f1e82]: SHOULD-NOT-SYNC-1797051943343
            - paragraph [ref=f1e83]: Alice-ACCEPT-1797052007951
            - paragraph [ref=f1e84]: Bob-ACCEPT-1797052007951
            - paragraph [ref=f1e85]: TAIL-B-1797052007951
            - heading "PERSIST-FMT-1797052014645" [level=2] [ref=f1e86]
            - paragraph [ref=f1e87]
            - paragraph [ref=f1e88]: OFFLINE-ALICE-1797052024484
            - paragraph [ref=f1e89]: Alice-ACCEPT-1797052215205
            - paragraph [ref=f1e90]: Bob-ACCEPT-1797052215205
            - paragraph [ref=f1e91]: TAIL-B-1797052215205
            - heading "PERSIST-FMT-1797052221574" [level=2] [ref=f1e92]
            - paragraph [ref=f1e93]
            - paragraph [ref=f1e94]: OFFLINE-ALICE-1797052231091
            - paragraph [ref=f1e95]: Alice-ACCEPT-1797052568730
            - paragraph [ref=f1e96]: Bob-ACCEPT-1797052568730
            - paragraph [ref=f1e97]: TAIL-B-1797052568730
            - heading "PERSIST-FMT-1797052577073" [level=2] [ref=f1e98]
            - paragraph [ref=f1e99]
            - paragraph [ref=f1e100]: OFFLINE-ALICE-1797052588186
            - paragraph [ref=f1e101]: Alice-ACCEPT-1797052792782
            - paragraph [ref=f1e102]: Bob-ACCEPT-1797052792782
            - paragraph [ref=f1e103]: TAIL-B-1797052792782
            - heading "PERSIST-FMT-1797052800501" [level=2] [ref=f1e104]
            - paragraph [ref=f1e105]
            - paragraph [ref=f1e106]: OFFLINE-ALICE-1797052810627
      - generic [ref=f1e107]:
        - complementary [ref=f1e109]:
          - heading "Sharing" [level=2] [ref=f1e110]
          - list [ref=f1e111]:
            - listitem [ref=f1e112]:
              - generic [ref=f1e113]:
                - text: Carol Viewer
                - generic [ref=f1e114]: (view)
                - text: demo
              - button "Remove" [ref=f1e115]
          - generic [ref=f1e116]:
            - generic [ref=f1e117]:
              - generic [ref=f1e118]: User
              - combobox "User" [ref=f1e119]:
                - option "Bob Editor (demo)" [selected]
                - option "Broly"
                - option "Carol Viewer (demo)"
                - option "Dana Tester"
            - generic [ref=f1e120]:
              - generic [ref=f1e121]: Permission
              - combobox "Permission" [ref=f1e122]:
                - option "View" [selected]
                - option "Edit"
            - button "Share" [ref=f1e123]
        - complementary [ref=f1e124]:
          - generic [ref=f1e125]:
            - heading "Versions" [level=2] [ref=f1e126]
            - button "Save snapshot" [ref=f1e127]
          - list [ref=f1e128]:
            - listitem [ref=f1e129]: No snapshots yet.
```