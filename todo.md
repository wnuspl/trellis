# todo

As of 11.29


# efficiency
- physics trivial rejection (likely uniform grid)
- BVH
Static tree
Dynamic tree + padding (tunable) move 
Sleeping tree (just map of gameobject -> node in static tree)
- If object has velocity 0 for X frames, add to static 

Dynamics:
- if something moves, check box fit
- recurse up to find

Process:
go down static tree, if a leaf is found OR totally in bounding box
-> check if static or sleeping and run right process
go down dynamic tree

Questions: does resolution vector require recheck bounding box ? prob

yes

Access bounding hierarchies through physics context



## maintenance
- more unit tests
- rereads and rewrites (priority: physics, instance, serialization, model (gameobject, component, behavior))

# decisions
- handling subclassed components: query (can return multiple per gameobject), strict query (will only match exact class)
- ref pinned instead
- query is deduped, per gameobject
- querycomponents (name wip) returns (gameobject, component) pairs (will be used in renderprocess)
- get is exact, getAll is polymorphic and returns set or whatever
- question: efficiency of finding subclasses of argument :-( (map of parent to children, recursively updated at runtime (when things are registered))
- - check claude for ref
- this gotta be documented well AF

# next steps
- text! (importing ttf files with asset loader)
- particles?
- audio
- properly synced scene loading
- auto texture choosing
- editor has html side bar (parses scene hierarchy and components)
- make behaviors accept gameobject who have subtypes versions of required components

## editor
- Rotation physics??
- Drag and drop
- Snapping to grid
- Click on sprite, not collider method: create a custom collider that loads?