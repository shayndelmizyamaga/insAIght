
package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.csit321g4.gith4ppens.insaight.dto.MaterialRequest;
import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.service.MaterialService;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;

@RestController
@RequestMapping("/material/api")
public class MaterialController {

    private final MaterialService mserv;
    private final CurrentUserProvider currentUser;

    public MaterialController(MaterialService mserv, CurrentUserProvider currentUser) {
        this.mserv = mserv;
        this.currentUser = currentUser;
    }

    // C - CREATE
    @PostMapping("/postNewMaterial")
    public MaterialEntity postMaterial(@RequestBody MaterialRequest request) {
        int userId = currentUser.getCurrentUserId();

        MaterialEntity material = new MaterialEntity(
            userId,
            request.title(),
            request.content()
        );

        return mserv.postMaterial(material, userId);
    }

    // R - READ
    @GetMapping("/getAllMaterials")
    public List<MaterialEntity> getAllMaterials() {
        return mserv.getAllMaterials(currentUser.getCurrentUserId());
    }

    // U - UPDATE
    @PutMapping("/putMaterial")
    public MaterialEntity putMaterial(@RequestParam int id, @RequestBody MaterialRequest request) {
        int userId = currentUser.getCurrentUserId();

        MaterialEntity newDetails = new MaterialEntity(
            userId,
            request.title(),
            request.content()
        );

        return mserv.putMaterial(id, newDetails, userId);
    }
    // D - DELETE
    @DeleteMapping("/deleteMaterial/{id}")
    public String deleteMaterial(@PathVariable int id) {
        return mserv.deleteMaterial(id, currentUser.getCurrentUserId());
    }

    // Handle missing material errors
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }
}
