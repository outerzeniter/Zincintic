// The animations played over whoever gets hit, healed or shielded. Each plays once, frame by frame.
// To add one, add it here and pick it in src/features/fight/scenes.ts. How to edit them: README.md in this folder.

import { type Tint, TINTS } from './art.ts';

type Effect = { color: string; frames: string[] };

const effect = (tint: Tint, ...frames: string[]): Effect => ({ color: TINTS[tint], frames });

export const EFFECT_ART = {
  slash: {
    color: '#ffffff',
    frames: [
      String.raw`
           //
         ///
             
             
             
`,
      String.raw`
           //
         ////
       ////  
     ///     
             
`,
      String.raw`
          /##
       /###/ 
     /###/   
   /##/      
 //          
`,
      String.raw`
           ' 
        ' .  
     ' .     
   ' .       
  .          
`,
    ],
  },
  smash: effect(
    'power',
    String.raw`
             
             
      ##     
             
             
`,
    String.raw`
             
    \ || /   
   -- ## --  
    / || \   
             
`,
    String.raw`
  \   ||   / 
    \ ## /   
 === #### ===
    / ## \   
  /   ||   \ 
`,
    String.raw`
  .   '    . 
     .  .    
 '         ' 
    .   .    
  '    .   ' 
`,
  ),
  bolt: effect(
    'heal',
    String.raw`
             
             
 =>          
             
             
`,
    String.raw`
             
             
 =======>    
             
             
`,
    String.raw`
        \ | /
         \|/ 
 =========*==
         /|\ 
        / | \
`,
    String.raw`
        .   .
             
   - - -  o  
             
        .   .
`,
  ),
  fire: effect(
    'hot',
    String.raw`
             
             
             
      ()     
     (  )    
`,
    String.raw`
             
      (      
     ( )  )  
    (  ) ( ) 
   (  ^^^  ) 
`,
    String.raw`
    (    )   
   ) (  ( )  
  ( ^ )( ^ ) 
 (  ^^^^^^  )
 ( ^^^^^^^^ )
`,
    String.raw`
   '   *   ' 
     *    '  
  '    '  *  
    *   *    
   .  '  .   
`,
  ),
  frost: effect(
    'cold',
    String.raw`
             
             
      *      
             
             
`,
    String.raw`
             
     \|/     
    --*--    
     /|\     
             
`,
    String.raw`
  *  _|_  *  
   \  |  /   
 |--- * ---| 
   /  |  \   
  *  -|-  *  
`,
    String.raw`
  .   '   .  
    *   *    
 '    .    ' 
    *   *    
  .   '   .  
`,
  ),
  toxin: effect(
    'poison',
    String.raw`
             
             
             
     o       
   o   o     
`,
    String.raw`
             
     o    .  
   o   O     
     O   o   
  o    o   O 
`,
    String.raw`
   O   .--.  
  o   ( xx ) 
    O  '||'  
  .-~~~~~~-. 
 (~~ ~~~ ~~~)
`,
    String.raw`
     ~   ~   
   ~   ~   ~ 
     .   .   
   .   ~   . 
  ~  .   ~   
`,
  ),
  spark: effect(
    'shock',
    String.raw`
       /     
      /_     
        /    
             
             
`,
    String.raw`
       /     
      /_     
        /    
       /_    
         /   
`,
    String.raw`
 _/\   /  /\_
    \ /_ /   
 --- *##* ---
    / /_ \   
 ~\/    / \/~
`,
    String.raw`
  z       z  
      z      
   z     z   
       z     
  z       z  
`,
  ),
  void: effect(
    'void',
    String.raw`
             
      ..     
     .  .    
      ''     
             
`,
    String.raw`
    .::::.   
   ::    ::  
   ::    ::  
    ':::::'  
             
`,
    String.raw`
  .:::::::.  
 ::: 0 1 ::: 
 :: 1 0 1 :: 
 ::: 0 1 ::: 
  ':::::::'  
`,
    String.raw`
  0       1  
     1  0    
  .        . 
    0   1    
  1       0  
`,
  ),
  shield: effect(
    'block',
    String.raw`
             
     ___     
    |   |    
     \_/     
             
`,
    String.raw`
   _______   
  |   |   |  
  | --+-- |  
   \  |  /   
    '-v-'    
`,
    String.raw`
  _________  
 |:::::::::| 
 |:: --- ::| 
  \:::::::/  
   '--v--'   
`,
    String.raw`
  .       .  
 |         | 
 |         | 
  \       /  
    ' v '    
`,
  ),
  heal: effect(
    'heal',
    String.raw`
             
             
      +      
             
             
`,
    String.raw`
             
   +     +   
      +      
    +   +    
             
`,
    String.raw`
  +   +   +  
     _|_     
  +   |   +  
    +   +    
  +       +  
`,
    String.raw`
  '   +   '  
             
    '   '    
  '       '  
             
`,
  ),
  boost: effect(
    'power',
    String.raw`
             
             
             
      ^      
     ^ ^     
`,
    String.raw`
             
      ^      
     / \     
    ^   ^    
   / \ / \   
`,
    String.raw`
      ^      
    // \\    
   // ^ \\   
     // \\   
    //   \\  
`,
    String.raw`
    '   '    
      '      
   '     '   
             
     . .     
`,
  ),
  // An artillery hit. It covers all the tiles it lands on, so it is drawn wider.
  shell: effect(
    'power',
    String.raw`
          |              
         \|/             
          V              
                         
                         
                         
`,
    String.raw`
                         
        . | .            
      '  \|/  '          
     - --(#)-- -         
      .  /|\  .          
                         
`,
    String.raw`
      .  \ | /  .        
   ' .  \###//  . '     
  - --(#########)-- -    
   . '  //###\  ' .     
      '  / | \  '        
     _.-'     '-._       
`,
    String.raw`
     .  (    )  .        
   (  )  .  .  (  )      
  .   ( .    . )   .     
    .   '    '   .       
   ' .    __    . '      
     _.-'    '-._        
`,
  ),
} satisfies Record<string, Effect>;

export type EffectName = keyof typeof EFFECT_ART;
