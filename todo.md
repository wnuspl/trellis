# todo

As of 11.29


# efficiency
- Balancing tree
- Sleeping tree?
- benchmarks


## maintenance
- more unit tests
- rereads and rewrites (priority: instance, serialization, model (gameobject, component, behavior), graphics)

# decisions
- rethink initialization (avoiding issue with behavior order dependence)
- Idea 1: providnig the "changes" in the blueprint
-   Issue: do parents get children changes? do blueprints implement the changes themselves (no but) like if i save a scene where i planet has a flag but then it dynamically adds a flag its two

# next steps
- text! (importing ttf files with asset loader)
- particles?
- audio
- multiple scenes buffered
- auto texture choosing
- editor has html side bar (parses scene hierarchy and components)
- make behaviors accept gameobject who have subtypes versions of required components

## editor
- Drag and drop
- Snapping to grid
- Click on sprite, not collider method: create a custom collider that loads?
