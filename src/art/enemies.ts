// The pictures of every enemy. To change one, edit the text between its backticks.
// To add one, use the enemy's id from src/game/enemies.ts as the name.
//
// Keep `String.raw` in front, so backslashes work, and don't use backticks or ${ in the art.
// Any size works: the game shrinks wide art until it fits. Ordinary keyboard characters line up
// on every phone; other symbols may not.

export const ENEMY_ART: Record<string, string> = {
  sentry: String.raw`
     ___|___
    /_______\
   |  [ O ]  |
   |_________|
  /|  |===|  |\
 / |  |===|  | \
[_]|__|===|__|[_]
   |##|   |##|
  /___|   |___\
`,

  'spark-bug': String.raw`
   \  *  /
    \_|_/
 .-(o . o)-.
/  /=====\  \
  /|=====|\
 / \=====/ \
    '   '
`,

  'wire-rat': String.raw`
    _     _
   (_)___(_)
   / o   o \
  =\   v   /=
   /'-...-'\
  | |#####| |
   \|_#_#_|/
    "     "~~~~~<
`,

  'patrol-drone': String.raw`
 <==+==>   <==+==>
    |_______|
   /|       |\
  | |  (@)  | |
   \|_______|/
     \__|__/
        |
        V
`,

  welder: String.raw`
     .-----.
     |[===]|
     |_____|    \|/
   __/|:::|\__ --*--
  |  ||:::||  |=='|\
  |__||:::||__|
     |_____|
     |  |  |
    /___|___\
`,

  gatekeeper: String.raw`
     |\  _/|\_  /|
     | \/  |  \/ |
     |___________|
     | <O>   <O> |
     |     ^     |
     |  |VVVVV|  |
   __|__|_____|__|__
  /  |  .-----.  |  \
 | # |  | (_) |  | # |
 | # |  |  |  |  | # |
 |___|  |__|__|  |___|
 (___)  /     \  (___)
     |_|       |_|
`,

  'frost-mite': String.raw`
     * . *
   \ _____ /
 --( o   o )--
   /\  ~  /\
 -/  '---'  \-
    /  |  \
`,

  'coolant-leech': String.raw`
    .-"""-.
   / o   o \
  |  .---.  |
  | (vvvvv) |
   \ '---' /
    )=====(
   (=======)
    )=====(__
     '-.____ )~
`,

  'cryo-golem': String.raw`
      /\_/\_/\
     |  _   _ |
     | [*] [*]|
   /\|   ===  |/\
  /  \________/  \
 |  * | /\/\ | *  |
 |____| \/\/ |____|
  \__/|______|\__/
      |__||__|
     /___||___\
`,

  'absolute-zero': String.raw`
        . * | * .
     *   \  |  /   *
   .  .---------.  .
    /   \\   //   \
 --|   (O)   (O)   |--
   |       0       |
 --|    _______    |--
    \  /_-_-_-_\  /
   .  '---------'  .
     *   /  |  \   *
        ' * | * '
         -273.15
`,

  'vine-crawler': String.raw`
   _\/_     _\/_
     \\_____//
    (  o   o  )
   /(    w    )\
  / /'-------'\ \
 @ / (~~~~~~~) \ @
  @   (~~~~~)   @
     @  @ @  @
`,

  'spore-pod': String.raw`
     .  o  .
   o  .---.  .
    /' o . '\
   | . (_) o |
   |  o  . . |
    \ . o   /
     '-----'
      \|||/
    ~~~~~~~~~
`,

  'moss-hulk': String.raw`
      ,;;;;;;,
    ,;;;;;;;;;;,
    ;; (O)(O) ;;
   ,;;   __   ;;,
  ;;;;;______;;;;;
 ;;;;|"      "|;;;;
 ;;; |  ;;;;  | ;;;
 (__)|;;;;;;;;|(__)
     ;;;;  ;;;;
    (____)(____)
`,

  'root-process': String.raw`
    \|/  _\|/_  \|/
     \\_/     \_//
      /  _   _  \
     |  (0) (0)  |
     |     |     |
      \  \===/  /
   ____\_______/____
  / /  / | | | \  \ \
 / /  /  | | |  \  \ \
/_/ _/  / /|\ \  \_ \_\
   /   / / | \ \   \
      ~ ~  ~  ~ ~
     $ kill -9 you
`,

  shade: String.raw`
     .:::::.
   .:::::::::.
   :: (o) (o)::
   ::::: :::::
   :::::::::::
    ::::::::::
    :: ::: :::
    :   ::  :
        .
`,

  lurker: String.raw`
 ________________
 ::::::::::::::::
 ::  _      _  ::
 :: (.)    (.) ::
 ::            ::
 :: /\/\/\/\/\ ::
 :: \/\/\/\/\/ ::
 ::::::::::::::::
  | |        | |
  J J        L L
`,

  'dim-turret': String.raw`
        _____
  =====|     |\
  =====| x x | |
       |_____|/
     ____|_____
    /_________/|
    |  |||||  ||
    |__|||||__|/
    /  /   \  \
   /__/     \__\
`,

  null: String.raw`
  0 0 0 0 0 0 0 0 0
  0               0
  0   __     __   0
  0  |  |   |  |  0
  0  |__|   |__|  0
  0               0
  0   _________   0
  0  |_|_|_|_|_|  0
  0               0
  0 0 0 0   0 0 0 0
      0 0     0
        0   0
`,
};
