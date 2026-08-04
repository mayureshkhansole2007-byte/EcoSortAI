def get_bin_info(waste_type):
    """
    Maps a waste type to its designated bin color and provides a disposal explanation.
    
    Args:
        waste_type (str): The type of waste (e.g., 'Plastic', 'Organic').
        
    Returns:
        dict: A dictionary containing 'color' and 'explanation'.
    """
    
    # Mapping configuration
    mapping = {
        'plastic': {
            'color': 'Blue',
            'explanation': 'Clean plastics like bottles and containers should be recycled in the blue bin.'
        },
        'paper': {
            'color': 'Blue',
            'explanation': 'Dry paper, cardboard, and newspapers go into the blue bin for recycling.'
        },
        'metal': {
            'color': 'Yellow',
            'explanation': 'Aluminium cans and metal scrap should be placed in the yellow bin.'
        },
        'glass': {
            'color': 'Yellow',
            'explanation': 'Glass jars and bottles belong in the yellow bin. Ensure they are empty and rinsed.'
        },
        'organic': {
            'color': 'Green',
            'explanation': 'Food scraps and biodegradable waste go to the green bin for composting.'
        },
        'e-waste': {
            'color': 'Red',
            'explanation': 'Electronics contain hazardous materials and must be disposed of in the red bin or at a collection center.'
        }
    }

    # Normalize input for case-insensitive matching
    key = waste_type.lower().strip()
    
    # Return info or a default response for unknown types
    return mapping.get(key, {
        'color': 'Gray',
        'explanation': 'Undefined waste type. Please dispose of in the general residual bin or check local guidelines.'
    })

# Example Usage:
# info = get_bin_info("Plastic")
# print(f"Bin Color: {info['color']}, Details: {info['explanation']}")
