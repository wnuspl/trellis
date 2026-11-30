# todo

As of 11.29


# efficiency
- physics trivial rejection (likely uniform grid)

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
## editor
- Rotation physics??
- Drag and drop
- Snapping to grid
- Click on sprite, not collider method: create a custom collider that loads?